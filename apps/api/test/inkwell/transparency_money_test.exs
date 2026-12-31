defmodule Inkwell.TransparencyMoneyTest do
  @moduledoc "Who counts as paying, the stores' payments, and how long what's left over lasts."
  use Inkwell.DataCase, async: false

  alias Inkwell.Accounts.User
  alias Inkwell.Billing.{StorePayment, StorePayments}
  alias Inkwell.Transparency

  @settings [:square, :transparency_subscriptions_fetcher, :transparency_payments_fetcher, :transparency_bills, :transparency_costs]

  setup do
    before = Map.new(@settings, &{&1, Application.get_env(:inkwell, &1)})

    on_exit(fn ->
      for {k, v} <- before do
        if is_nil(v), do: Application.delete_env(:inkwell, k), else: Application.put_env(:inkwell, k, v)
      end

      Transparency.clear_cache()
    end)

    Application.put_env(
      :inkwell,
      :square,
      Keyword.merge(before[:square] || [],
        plus_plan_variation_id: "V_MONTH",
        plus_annual_plan_variation_id: "V_YEAR",
        plus_supporter_plan_variation_id: "V_SUP",
        plus_supporter_annual_plan_variation_id: "V_SUP_YEAR",
        donor_plan_variation_1: "V_D1"
      )
    )

    # Bills up to the end of last month, so nothing is estimated on the 1st
    # and little is on other days; each test compares against the live cost.
    Application.put_env(:inkwell, :transparency_costs, [{"Hosting", 8000, "x"}])
    Application.put_env(:inkwell, :transparency_bills, [{Date.beginning_of_month(Date.utc_today()), 10_000}])
    square([], [])
    :ok
  end

  defp square(subs, payments) do
    Transparency.clear_cache()
    Application.put_env(:inkwell, :transparency_subscriptions_fetcher, fn -> {:ok, subs} end)
    Application.put_env(:inkwell, :transparency_payments_fetcher, fn -> {:ok, payments} end)
  end

  defp sub(customer, variation, opts \\ []) do
    %{
      "status" => opts[:status] || "ACTIVE",
      "customer_id" => customer,
      "plan_variation_id" => variation,
      "charged_through_date" => opts[:through] && Date.to_iso8601(opts[:through])
    }
  end

  defp paid(cents, customer \\ "C_someone"),
    do: %{"status" => "COMPLETED", "customer_id" => customer, "amount_money" => %{"amount" => cents}}

  defp member(attrs), do: create_user() |> Ecto.Changeset.change(attrs) |> Repo.update!()

  defp plus(customer, status \\ "active"),
    do: member(square_customer_id: customer, subscription_tier: "plus", subscription_status: status)

  defp apple_tx(user, overrides \\ %{}) do
    now = System.system_time(:millisecond)

    Map.merge(
      %{
        "transactionId" => "tx-#{System.unique_integer([:positive])}",
        "productId" => "social.inkwell.plus.member_monthly",
        "appAccountToken" => user.id,
        "environment" => "Production",
        "price" => 5000,
        "currency" => "USD",
        "purchaseDate" => now,
        "expiresDate" => now + 30 * 86_400_000
      },
      overrides
    )
  end

  test "monthly and yearly members both count, a yearly one as a twelfth of what they paid" do
    plus("C1")
    plus("C2")
    in_a_year = Date.add(Date.utc_today(), 365)
    square([sub("C1", "V_MONTH"), sub("C2", "V_YEAR", through: in_a_year)], [])

    stats = Transparency.stats()
    assert stats.monthly_revenue_cents == 500 + 417
    assert stats.paying_monthly == 1
    assert stats.paying_yearly == 1
    assert stats.monthly_paying_members == 2
  end

  test "a member whose renewal failed, or who was closed over it, isn't counted" do
    plus("C1")
    plus("C_late", "past_due")
    member(square_customer_id: "C_closed", subscription_tier: "free", subscription_status: "canceled")
    # Canceled but paid up: they still have Plus, and still count.
    plus("C_leaving", "canceled")

    square(for(c <- ["C1", "C_late", "C_closed", "C_leaving"], do: sub(c, "V_MONTH")), [])

    stats = Transparency.stats()
    assert stats.monthly_paying_members == 2
    assert stats.monthly_revenue_cents == 1000
  end

  test "the admins' own subscription and payments stay out" do
    member(role: "admin", square_customer_id: "C_admin", subscription_tier: "plus", subscription_status: "active")
    square([sub("C_admin", "V_MONTH")], [paid(500, "C_admin"), paid(9900)])

    stats = Transparency.stats()
    assert stats.monthly_paying_members == 0
    assert stats.lifetime.paid_cents == 9900
  end

  test "an App Store payment counts each month and in the total, after Apple's fee" do
    user = member(subscription_tier: "plus", subscription_status: "active")
    tx = apple_tx(user)
    assert StorePayments.record_app_store(user, tx) == :ok
    # Apple repeats itself; it's still one payment.
    StorePayments.record_app_store(user, tx)

    assert [%StorePayment{amount_cents: 500, net_cents: 350, plan: "member-monthly"}] = Repo.all(StorePayment)

    square([], [paid(9900)])
    stats = Transparency.stats()
    assert stats.monthly_revenue_cents == 500
    assert stats.paying_monthly == 1
    assert stats.lifetime.paid_cents == 9900 + 350
  end

  test "sandbox purchases aren't money, and a refund takes the payment back out" do
    user = member(subscription_tier: "plus", subscription_status: "active")
    assert StorePayments.record_app_store(user, apple_tx(user, %{"environment" => "Sandbox"})) == :ignored
    assert Repo.all(StorePayment) == []

    tx = apple_tx(user)
    StorePayments.record_app_store(user, tx)
    assert StorePayments.total_net_cents() == 350
    StorePayments.record_app_store(user, Map.put(tx, "revocationDate", System.system_time(:millisecond)))
    assert StorePayments.total_net_cents() == 0
    assert StorePayments.current_members() == []
  end

  test "someone paying in another currency counts at the US price" do
    user = member(subscription_tier: "plus")
    StorePayments.record_app_store(user, apple_tx(user, %{"price" => 5_990, "currency" => "EUR"}))
    assert [%{amount_cents: 500}] = Repo.all(StorePayment)
  end

  test "a store member whose time ran out without a renewal drops out of the monthly number" do
    user = member(subscription_tier: "plus", subscription_status: "past_due")
    past = System.system_time(:millisecond) - 86_400_000
    StorePayments.record_app_store(user, apple_tx(user, %{"expiresDate" => past}))
    square([], [])

    stats = Transparency.stats()
    assert stats.monthly_revenue_cents == 0
    assert stats.lifetime.paid_cents == 350
  end

  test "Google Play payments are recorded once per order, and test purchases never" do
    user = member(subscription_tier: "plus", subscription_status: "active")

    line = %{
      "expiryTime" => DateTime.utc_now() |> DateTime.add(200, :day) |> DateTime.to_iso8601(),
      "offerDetails" => %{"basePlanId" => "member-yearly"},
      "autoRenewingPlan" => %{"recurringPrice" => %{"currencyCode" => "USD", "units" => "50"}}
    }

    sub = %{"subscriptionState" => "SUBSCRIPTION_STATE_ACTIVE", "latestOrderId" => "GPA.1"}
    assert StorePayments.record_google_play(user, Map.put(sub, "testPurchase", %{}), line) == :ignored
    StorePayments.record_google_play(user, sub, line)
    StorePayments.record_google_play(user, sub, line)
    # A renewal that failed has an order too, but no money.
    StorePayments.record_google_play(user, %{sub | "subscriptionState" => "SUBSCRIPTION_STATE_IN_GRACE_PERIOD", "latestOrderId" => "GPA.1..0"}, line)

    assert [%StorePayment{store: "google_play", amount_cents: 5000, net_cents: 4250}] = Repo.all(StorePayment)

    stats = Transparency.stats()
    assert stats.paying_yearly == 1
    assert stats.monthly_revenue_cents == 417
  end

  test "deleting an account keeps the money in the total" do
    user = member(subscription_tier: "plus")
    StorePayments.record_app_store(user, apple_tx(user))
    Repo.delete!(Repo.get!(User, user.id))
    assert StorePayments.total_net_cents() == 350
    assert StorePayments.current_members() == []
  end

  test "what's left over leaves out the yearly money for months still to come" do
    plus("C1")
    half = Date.add(Date.utc_today(), 73)
    square([sub("C1", "V_YEAR", through: half)], [paid(50_000), paid(5000, "C1")])

    life = Transparency.stats().lifetime
    # 73 of 365 days left: a fifth of $50.
    assert life.set_aside_cents == 1000
    assert life.ahead_cents == 55_000 - life.cost_cents - 1000
    assert life.behind_cents == 0
  end

  test "runway: what's left over divided by what members don't cover each month" do
    assert Transparency.runway(30_000, 6000) == %{months: 5, days: 0}
    # Half a month is 15 days.
    assert Transparency.runway(33_000, 6000) == %{months: 5, days: 15}
    assert Transparency.runway(1000, 6000) == %{months: 0, days: 5}
    # Nothing left over, not known, or members already cover the bills.
    assert Transparency.runway(0, 6000) == nil
    assert Transparency.runway(nil, 6000) == nil
    assert Transparency.runway(30_000, 0) == nil
    assert Transparency.runway(30_000, -100) == nil
  end

  test "stats carries the runway, worked out from the numbers beside it" do
    plus("C1")
    square([sub("C1", "V_MONTH")], [paid(60_000)])
    stats = Transparency.stats()

    assert stats.runway == Transparency.runway(stats.lifetime.ahead_cents, stats.monthly_cost_cents - stats.monthly_revenue_cents)
    assert stats.runway.months >= 5
  end

  test "Square not answering keeps the last good numbers rather than an estimate" do
    plus("C1")
    square([sub("C1", "V_YEAR", through: Date.add(Date.utc_today(), 365))], [])
    assert Transparency.stats().revenue_source == "square"

    # An hour later, Square is down.
    key = {Transparency, :revenue}
    {at, value} = :persistent_term.get(key)
    :persistent_term.put(key, {at - 4000, value})
    Application.put_env(:inkwell, :transparency_subscriptions_fetcher, fn -> {:error, :timeout} end)

    stats = Transparency.stats()
    assert stats.revenue_source == "square"
    assert stats.monthly_revenue_cents == 417
  end
end
