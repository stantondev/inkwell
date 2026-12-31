defmodule Inkwell.Billing.StorePayments do
  @moduledoc """
  Money paid through the App Store and Google Play, for /transparency.

  Square lists its payments when asked; the stores don't, so each payment is
  written down when the store tells us about it (a purchase, a renewal). A
  payment is kept once however often the store repeats itself. Test purchases
  (Apple's sandbox, Google's license testers) are never recorded.

  Amounts are US cents. Someone paying in another currency is counted at the
  plan's US price. `net_cents` is what's left after the store's fee, from
  `config :inkwell, :store_fee_percent`, fixed when the payment is recorded
  so a later change of rate doesn't rewrite the past. Google Play refunds
  aren't seen here; Apple's are.
  """

  import Ecto.Query
  require Logger

  alias Inkwell.Accounts.User
  alias Inkwell.Billing.StorePayment
  alias Inkwell.Repo

  @plan_cents %{
    "member-monthly" => 500,
    "member-yearly" => 5000,
    "supporter-monthly" => 1000,
    "supporter-yearly" => 10_000
  }

  @doc "A plan's US price in cents, or nil."
  def plan_cents(plan), do: Map.get(@plan_cents, plan)

  def yearly?(plan), do: is_binary(plan) and String.ends_with?(plan, "-yearly")

  @doc "Record (or mark refunded) one App Store transaction, already checked and decoded."
  def record_app_store(%User{} = user, %{"environment" => "Production", "transactionId" => id} = tx)
      when is_binary(id) do
    plan = Inkwell.Billing.AppStore.plan_for(tx["productId"])

    # Apple gives the price in thousandths of the currency's unit.
    paid = if tx["currency"] == "USD" and is_integer(tx["price"]), do: round(tx["price"] / 10)

    if tx["revocationDate"] do
      mark_refunded("app_store", id, from_ms(tx["revocationDate"]))
    else
      record("app_store", id, user, plan, paid, from_ms(tx["purchaseDate"]), from_ms(tx["expiresDate"]))
    end
  end

  def record_app_store(_, _), do: :ignored

  @doc "Record the latest payment of a Google Play subscription (a subscriptionsv2 resource and its line item)."
  def record_google_play(_user, %{"testPurchase" => _}, _line), do: :ignored

  def record_google_play(%User{} = user, sub, line) do
    # latestOrderId also moves on when a renewal fails, so it only counts
    # while the subscription is paid up.
    order =
      line["latestSuccessfulOrderId"] ||
        if(sub["subscriptionState"] in ["SUBSCRIPTION_STATE_ACTIVE", "SUBSCRIPTION_STATE_CANCELED"], do: sub["latestOrderId"])

    if is_binary(order) do
      plan = get_in(line, ["offerDetails", "basePlanId"])
      price = get_in(line, ["autoRenewingPlan", "recurringPrice"])
      record("google_play", order, user, plan, google_cents(price), nil, parse_time(line["expiryTime"]))
    else
      :ignored
    end
  end

  defp google_cents(%{"currencyCode" => "USD"} = price) do
    {units, _} = Integer.parse(to_string(price["units"] || "0"))
    units * 100 + round((price["nanos"] || 0) / 10_000_000)
  end

  defp google_cents(_), do: nil

  # A purchase must never fail because its bookkeeping did.
  defp record(store, id, user, plan, paid, paid_at, paid_through) do
    amount = paid || plan_cents(plan)

    if is_integer(amount) and amount > 0 do
      %StorePayment{}
      |> StorePayment.changeset(%{
        store: store,
        transaction_id: id,
        user_id: user.id,
        plan: plan,
        amount_cents: amount,
        net_cents: round(amount * (100 - fee_percent(store)) / 100),
        paid_at: paid_at || DateTime.utc_now(),
        paid_through: paid_through
      })
      |> Repo.insert(on_conflict: :nothing, conflict_target: [:store, :transaction_id])
      |> case do
        {:ok, _} -> :ok
        {:error, changeset} -> log_failure(store, changeset.errors)
      end
    else
      :ignored
    end
  rescue
    e -> log_failure(store, Exception.message(e))
  end

  defp mark_refunded(store, id, at) do
    from(p in StorePayment, where: p.store == ^store and p.transaction_id == ^id and is_nil(p.refunded_at))
    |> Repo.update_all(set: [refunded_at: at, updated_at: DateTime.utc_now()])

    :ok
  rescue
    e -> log_failure(store, Exception.message(e))
  end

  defp log_failure(store, reason) do
    Logger.error("StorePayments: a #{store} payment wasn't recorded: #{inspect(reason)}")
    :error
  end

  defp fee_percent(store),
    do: Application.get_env(:inkwell, :store_fee_percent, %{}) |> Map.get(store, 30)

  @doc "Everything the stores have paid out or will, less refunds, leaving out `except` (user ids)."
  def total_net_cents(except \\ []) do
    from(p in StorePayment,
      where: is_nil(p.refunded_at),
      where: is_nil(p.user_id) or p.user_id not in ^except,
      select: coalesce(sum(p.net_cents), 0)
    )
    |> Repo.one()
  end

  @doc """
  Members whose store subscription is paid up right now: `[%{user_id, plan,
  paid_through}]`, one per member (their latest payment), leaving out `except`.
  A failed renewal drops out by itself, since nothing new was paid.
  """
  def current_members(except \\ [], now \\ DateTime.utc_now()) do
    from(p in StorePayment,
      join: u in User,
      on: u.id == p.user_id,
      where: is_nil(p.refunded_at) and p.paid_through > ^now,
      where: u.subscription_tier == "plus" and u.id not in ^except,
      distinct: p.user_id,
      order_by: [asc: p.user_id, desc: p.paid_at],
      select: %{user_id: p.user_id, plan: p.plan, paid_through: p.paid_through}
    )
    |> Repo.all()
  end

  defp from_ms(ms) when is_integer(ms), do: DateTime.from_unix!(ms * 1000, :microsecond)
  defp from_ms(_), do: nil

  defp parse_time(value) when is_binary(value) do
    case DateTime.from_iso8601(value) do
      {:ok, %DateTime{microsecond: {us, _}} = at, _} -> %{at | microsecond: {us, 6}}
      _ -> nil
    end
  end

  defp parse_time(_), do: nil
end
