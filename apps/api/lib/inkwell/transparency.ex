defmodule Inkwell.Transparency do
  @moduledoc """
  Public numbers for the /transparency page: what Inkwell costs to run, what
  comes in, and how much of the monthly bill members cover.

  Costs are configured by hand in `config :inkwell, :transparency_costs`
  (update them when a bill changes). Admin accounts are excluded so the
  founder paying for their own account doesn't inflate the numbers.

  **Each month**: members who are paid up right now, through Square, the App
  Store or Google Play, at the price they pay. A yearly member counts as a
  twelfth of it. Someone whose last renewal failed isn't counted until it's
  paid (Square keeps calling that subscription ACTIVE).

  **What's left over**: everything members have paid, less what Inkwell has
  cost, less the part of yearly payments that is for months still to come.
  That part is already in the monthly number, so leaving it in here would
  count it twice. `runway/2` says how long the rest covers the gap between
  the monthly bills and the monthly members.

  The Square-backed part is cached for an hour. If Square can't be reached
  the last good numbers stay, or a database estimate if there are none, so
  the page never errors.
  """

  alias Inkwell.Accounts.User
  alias Inkwell.Billing.Founding
  alias Inkwell.Billing.StorePayments
  alias Inkwell.Repo
  alias Inkwell.Square

  import Ecto.Query

  require Logger

  @cache_key {__MODULE__, :revenue}
  @cache_ttl_seconds 3600

  def stats do
    costs = costs()
    monthly_cost_cents = Enum.reduce(costs, 0, &(&1.monthly_cents + &2))
    revenue = revenue()
    founding = Founding.status()
    lifetime = lifetime(Date.utc_today(), revenue.set_aside_cents)

    %{
      as_of: DateTime.utc_now(),
      costs: costs,
      monthly_cost_cents: monthly_cost_cents,
      monthly_revenue_cents: revenue.monthly_cents,
      revenue_source: revenue.source,
      percent_covered:
        if(monthly_cost_cents > 0,
          do: min(round(revenue.monthly_cents * 100 / monthly_cost_cents), 999),
          else: 0
        ),
      # Founding Members paid once and have no subscription, but they are
      # paying members all the same.
      paying_members: revenue.paying_members + founding.sold,
      monthly_paying_members: revenue.paying_members,
      paying_monthly: revenue.paying_monthly,
      paying_yearly: revenue.paying_yearly,
      founding: founding,
      lifetime: lifetime,
      runway: runway(lifetime.ahead_cents, monthly_cost_cents - revenue.monthly_cents),
      users: user_counts(),
      participation: Inkwell.Transparency.Participation.months()
    }
  end

  @doc """
  Since launch: what running Inkwell has cost (the real monthly bills in
  `:transparency_bills`, plus an estimate for any month after the last one,
  from today's `:transparency_costs`), what members have paid (every
  completed Square, App Store and Google Play payment after fees, not
  counting the admins' own), and the difference: `behind_cents` if members
  have paid less than it cost, `ahead_cents` if more, once `set_aside_cents`
  (yearly payments for months still to come) is taken off. `paid_cents` is
  nil when Square can't be reached and nothing is cached.
  """
  def lifetime(today \\ Date.utc_today(), set_aside_cents \\ 0) do
    started_on = Application.get_env(:inkwell, :transparency_started_on, ~D[2026-02-20])
    bills = Application.get_env(:inkwell, :transparency_bills, []) |> Enum.sort_by(&elem(&1, 0), Date)
    billed = Enum.reduce(bills, 0, fn {_, cents}, acc -> acc + cents end)

    # Months with no bill yet (the one in progress, or any not entered) are
    # estimated at today's monthly cost.
    estimate_from =
      case List.last(bills) do
        {month, _} -> month |> Date.end_of_month() |> Date.add(1)
        nil -> started_on
      end

    monthly = Enum.reduce(costs(), 0, &(&1.monthly_cents + &2))
    estimated = cost_between([{estimate_from, monthly}], estimate_from, today)
    cost = billed + estimated
    paid = lifetime_paid()

    %{
      started_on: started_on,
      days: max(Date.diff(today, started_on), 0),
      costs_since: (case bills do
        [{first, _} | _] -> first
        [] -> started_on
      end),
      billed_through: (case List.last(bills) do
        {month, _} -> Date.end_of_month(month)
        nil -> nil
      end),
      cost_cents: cost,
      estimated_cents: estimated,
      paid_cents: paid,
      behind_cents: if(is_integer(paid), do: max(cost - paid, 0), else: nil),
      set_aside_cents: set_aside_cents,
      ahead_cents: if(is_integer(paid), do: max(paid - cost - set_aside_cents, 0), else: nil)
    }
  end

  # An average month, in days.
  @month_days 365.25 / 12

  @doc """
  How long `ahead_cents` lasts if it pays the part of each month's bills that
  members don't (`gap_cents`): `%{months, days}`, rounded down. Nil when there
  is nothing left over, or no gap to fill.
  """
  def runway(ahead_cents, gap_cents)
      when is_integer(ahead_cents) and ahead_cents > 0 and gap_cents > 0 do
    %{
      months: div(ahead_cents, gap_cents),
      days: trunc(rem(ahead_cents, gap_cents) / gap_cents * @month_days)
    }
  end

  def runway(_, _), do: nil

  @doc """
  Cost in cents from `from` up to `to`, given `[{start_date, monthly_cents}]`
  periods (each runs until the next one starts). A month is 1/12 of a year.
  """
  def cost_between(history, %Date{} = from, %Date{} = to) do
    periods = Enum.sort_by(history, &elem(&1, 0), Date)
    ends = Enum.map(Enum.drop(periods, 1), &elem(&1, 0)) ++ [to]

    periods
    |> Enum.zip(ends)
    |> Enum.reduce(0, fn {{start, monthly}, finish}, acc ->
      start = Enum.max([start, from], Date)
      finish = Enum.min([finish, to], Date)
      days = max(Date.diff(finish, start), 0)
      acc + round(days * monthly * 12 / 365.25)
    end)
  end

  @paid_cache_key {__MODULE__, :lifetime_paid}

  defp lifetime_paid do
    now = System.system_time(:second)

    case :persistent_term.get(@paid_cache_key, nil) do
      {cached_at, value} when now - cached_at < @cache_ttl_seconds ->
        value

      cached ->
        case compute_lifetime_paid() do
          {:ok, value} ->
            :persistent_term.put(@paid_cache_key, {now, value})
            value

          :error ->
            # Keep showing the last good number rather than nothing.
            case cached do
              {_, value} -> value
              _ -> nil
            end
        end
    end
  end

  defp compute_lifetime_paid do
    started_on = Application.get_env(:inkwell, :transparency_started_on, ~D[2026-02-20])
    {:ok, since} = DateTime.new(started_on, ~T[00:00:00], "Etc/UTC")

    admins = MapSet.to_list(admin_user_ids())

    admin_customers =
      from(u in User,
        where: u.id in ^admins and not is_nil(u.square_customer_id),
        select: u.square_customer_id
      )
      |> Repo.all()
      |> MapSet.new()

    case fetch(:transparency_payments_fetcher, fn -> Square.list_payments_since(since) end) do
      {:ok, payments} ->
        square =
          payments
          |> Enum.filter(&(&1["status"] == "COMPLETED"))
          |> Enum.reject(&MapSet.member?(admin_customers, &1["customer_id"]))
          |> Enum.map(&net_cents/1)
          |> Enum.sum()

        {:ok, square + StorePayments.total_net_cents(admins)}

      {:error, reason} ->
        Logger.warning("[Transparency] lifetime payments unavailable: #{inspect(reason)}")
        :error
    end
  rescue
    e ->
      Logger.warning("[Transparency] lifetime payments failed: #{Exception.message(e)}")
      :error
  end

  @doc false
  # What reached Inkwell from one payment: the amount, less refunds and Square's fee.
  def net_cents(payment) do
    amount = get_in(payment, ["amount_money", "amount"]) || 0
    refunded = get_in(payment, ["refunded_money", "amount"]) || 0

    fees =
      (payment["processing_fee"] || [])
      |> Enum.map(&(get_in(&1, ["amount_money", "amount"]) || 0))
      |> Enum.sum()

    max(amount - refunded - fees, 0)
  end

  def costs do
    Application.get_env(:inkwell, :transparency_costs, [])
    |> Enum.map(fn {label, cents, note} -> %{label: label, monthly_cents: cents, note: note} end)
  end

  defp user_counts do
    month_ago = DateTime.add(DateTime.utc_now(), -30, :day)

    total =
      from(u in User,
        # The relay actor is a machine account, not a member (matches NodeInfo).
        # Accounts the spam checker has limited aren't counted either: nearly
        # all of them are spam, and they'd inflate both numbers.
        where:
          is_nil(u.blocked_at) and u.username != ^Inkwell.Federation.InstanceActor.username(),
        where: is_nil(u.moderation_state) or u.moderation_state != "limited",
        select: count(u.id)
      )
      |> Repo.one()

    writers_30d =
      from(e in Inkwell.Journals.Entry,
        join: u in User,
        on: u.id == e.user_id,
        where: e.status == :published and e.published_at >= ^month_ago,
        where: is_nil(u.blocked_at),
        where: is_nil(u.moderation_state) or u.moderation_state != "limited",
        select: count(e.user_id, :distinct)
      )
      |> Repo.one()

    %{total: total, active_writers_30d: writers_30d}
  end

  defp admin_user_ids do
    admin_usernames = Application.get_env(:inkwell, :admin_usernames, [])

    from(u in User, where: u.role == "admin" or u.username in ^admin_usernames, select: u.id)
    |> Repo.all()
    |> MapSet.new()
  end

  defp revenue do
    now = System.system_time(:second)

    case :persistent_term.get(@cache_key, nil) do
      {cached_at, value} when now - cached_at < @cache_ttl_seconds ->
        value

      cached ->
        value =
          case {compute_revenue(), cached} do
            # Square didn't answer: the last good numbers beat an estimate.
            {%{source: "estimate"}, {_, %{source: "square"} = last_good}} -> last_good
            {fresh, _} -> fresh
          end

        :persistent_term.put(@cache_key, {now, value})
        value
    end
  end

  # Tests stand in for Square through these settings.
  defp fetch(setting, square) do
    case Application.get_env(:inkwell, setting) do
      nil -> square.()
      stub -> stub.()
    end
  end

  @doc false
  def clear_cache do
    :persistent_term.erase(@cache_key)
    :persistent_term.erase(@paid_cache_key)
    Inkwell.Transparency.Participation.clear_cache()
  end

  defp compute_revenue do
    admins = admin_user_ids()

    case fetch(:transparency_subscriptions_fetcher, &Square.list_all_subscriptions/0) do
      {:ok, subs} ->
        summarize(square_members(subs, admins) ++ store_members(admins), "square")

      {:error, reason} ->
        Logger.warning("[Transparency] Square unavailable, using estimate: #{inspect(reason)}")
        summarize(estimated_members(admins) ++ store_members(admins), "estimate")
    end
  rescue
    e ->
      Logger.warning("[Transparency] revenue failed, using estimate: #{Exception.message(e)}")
      admins = admin_user_ids()
      summarize(estimated_members(admins) ++ store_members(admins), "estimate")
  end

  defp summarize(members, source) do
    {yearly, monthly} = Enum.split_with(members, & &1.yearly?)

    %{
      monthly_cents: members |> Enum.map(& &1.monthly_cents) |> Enum.sum(),
      set_aside_cents: members |> Enum.map(& &1.set_aside_cents) |> Enum.sum(),
      paying_members: count_people(members),
      paying_monthly: count_people(monthly),
      paying_yearly: count_people(yearly),
      source: source
    }
  end

  defp count_people(members), do: members |> Enum.uniq_by(& &1.who) |> length()

  # One paid-up subscription: who (one person can hold two), what it brings in
  # a month, and how much of a yearly payment is for the months still to come.
  defp member(who, price_cents, false, _paid_through),
    do: %{who: who, yearly?: false, monthly_cents: price_cents, set_aside_cents: 0}

  defp member(who, price_cents, true, paid_through) do
    days_left = paid_through |> Date.diff(Date.utc_today()) |> max(0) |> min(365)

    %{
      who: who,
      yearly?: true,
      monthly_cents: round(price_cents / 12),
      set_aside_cents: round(price_cents * days_left / 365)
    }
  end

  defp square_members(subs, admins) do
    config = Application.get_env(:inkwell, :square, [])

    users =
      from(u in User,
        where: not is_nil(u.square_customer_id),
        select:
          {u.square_customer_id,
           %{id: u.id, tier: u.subscription_tier, status: u.subscription_status, donor: u.ink_donor_status}}
      )
      |> Repo.all()
      |> Map.new()

    for sub <- subs,
        sub["status"] == "ACTIVE",
        user = Map.get(users, sub["customer_id"]) || :unknown,
        user == :unknown or not MapSet.member?(admins, user.id),
        {price, kind} = plan(sub["plan_variation_id"], config),
        paid_up?(user, kind) do
      member(sub["customer_id"], price, kind == :yearly, paid_through(sub))
    end
  end

  # Square leaves a subscription ACTIVE when a renewal isn't paid, so what we
  # know about the member decides: past_due while they have time to pay, and
  # off Plus once that has run out (Billing.UnpaidRenewals).
  defp paid_up?(:unknown, _kind), do: true
  defp paid_up?(user, :donor), do: user.donor == "active"
  defp paid_up?(user, _plus), do: user.tier == "plus" and user.status != "past_due"

  defp paid_through(sub) do
    with date when is_binary(date) <- sub["charged_through_date"],
         {:ok, date} <- Date.from_iso8601(date) do
      date
    else
      # Just started, not charged yet as far as Square's list goes.
      _ -> Date.add(Date.utc_today(), 365)
    end
  end

  defp store_members(admins) do
    for m <- StorePayments.current_members(MapSet.to_list(admins)),
        price = StorePayments.plan_cents(m.plan) do
      member(m.user_id, price, StorePayments.yearly?(m.plan), DateTime.to_date(m.paid_through))
    end
  end

  defp plan(nil, _config), do: {500, :monthly}

  defp plan(variation, config) do
    cond do
      variation == config[:plus_annual_plan_variation_id] -> {Square.plus_annual_cents(), :yearly}
      variation == config[:plus_supporter_plan_variation_id] -> {Square.plus_supporter_cents(), :monthly}
      variation == config[:plus_supporter_annual_plan_variation_id] -> {Square.plus_supporter_annual_cents(), :yearly}
      variation == config[:donor_plan_variation_1] -> {100, :donor}
      variation == config[:donor_plan_variation_2] -> {200, :donor}
      variation == config[:donor_plan_variation_3] -> {300, :donor}
      true -> {500, :monthly}
    end
  end

  # Database-only fallback: active Square subscribers, all at the monthly
  # price (we don't store which plan a Square member is on).
  defp estimated_members(admins) do
    admin_ids = MapSet.to_list(admins)

    plus =
      from(u in User,
        where: not is_nil(u.square_subscription_id) and u.subscription_status == "active",
        where: is_nil(u.founding_member_number),
        where: u.id not in ^admin_ids,
        select: {u.id, 500}
      )
      |> Repo.all()

    donors =
      from(u in User,
        where: not is_nil(u.square_donor_subscription_id) and u.ink_donor_status == "active",
        where: u.id not in ^admin_ids,
        select: {u.id, coalesce(u.ink_donor_amount_cents, 0)}
      )
      |> Repo.all()

    for {id, cents} <- plus ++ donors, do: member(id, cents, false, nil)
  end
end
