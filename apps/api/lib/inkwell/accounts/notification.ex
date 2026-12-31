defmodule Inkwell.Accounts.Notification do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}
  @foreign_key_type :binary_id

  schema "notifications" do
    field :type, Ecto.Enum, values: [:comment, :follow_request, :follow_accepted, :mention, :community_invite, :tip, :like, :stamp, :ink, :reprint, :feedback_status_change, :feedback_comment, :feedback_vote, :feedback_mention, :letter, :report, :invite_accepted, :poll_comment, :poll_mention, :fediverse_follow, :fediverse_mention, :circle_response, :circle_mention, :circle_new_member, :circle_prompt, :circle_prompt_response, :circle_owner, :writer_plan_subscribe, :reply, :guestbook, :margin_note, :warning, :new_entry, :sticker_gift, :first_entry, :pen_pal_match, :year_page]
    field :target_type, :string
    field :target_id, :binary_id
    field :read, :boolean, default: false
    field :data, :map, default: %{}

    belongs_to :user, Inkwell.Accounts.User
    belongs_to :actor, Inkwell.Accounts.User

    timestamps(type: :utc_datetime_usec)
  end

  def changeset(notification, attrs) do
    notification
    |> cast(attrs, [:type, :user_id, :actor_id, :target_type, :target_id, :read, :data])
    |> validate_required([:type, :user_id])
  end
end
