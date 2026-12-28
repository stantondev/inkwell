defmodule Inkwell.MixProject do
  use Mix.Project

  def project do
    [
      app: :inkwell,
      version: "0.0.1",
      elixir: "~> 1.17",
      elixirc_paths: elixirc_paths(Mix.env()),
      start_permanent: Mix.env() == :prod,
      aliases: aliases(),
      deps: deps()
    ]
  end

  def application do
    [
      mod: {Inkwell.Application, []},
      extra_applications: [:logger, :runtime_tools, :inets, :ssl]
    ]
  end

  defp elixirc_paths(:test), do: ["lib", "test/support"]
  defp elixirc_paths(_), do: ["lib"]

  defp deps do
    [
      {:phoenix, "~> 1.8.0"},
      {:phoenix_ecto, "~> 4.6"},
      {:ecto_sql, "~> 3.12"},
      {:postgrex, ">= 0.0.0"},
      {:phoenix_live_dashboard, "~> 0.8"},
      {:telemetry_metrics, "~> 1.0"},
      {:telemetry_poller, "~> 1.0"},
      {:jason, "~> 1.4"},
      {:bandit, "~> 1.0"},
      {:cors_plug, "~> 3.0"},
      {:oban, "~> 2.18"},
      {:atomex, "~> 0.5"},
      {:slugify, "~> 1.3"},
      {:bcrypt_elixir, "~> 3.0"},
      {:nimble_csv, "~> 1.2"},
      {:saxy, "~> 1.5"},
      # Parser-based allowlist HTML sanitizing (Inkwell.HtmlSanitizer)
      {:html_sanitize_ex, "~> 1.5"},
      {:gen_smtp, "~> 1.2"},
      # ES256 tokens and signatures (web push, APNs, App Store, Bluesky)
      {:jose, "~> 1.11"},
      # Object storage (Tigris, S3-compatible): built-in AWS SigV4 signing
      {:req, "~> 0.5"},
      # Size- and time-limited downloads (Inkwell.Download); req already uses it
      {:mint, "~> 1.7"},
      # IANA time zones (newsletter digests go out at the writer's local hour)
      {:tz, "~> 0.28"}
    ]
  end

  defp aliases do
    [
      setup: ["deps.get", "ecto.setup"],
      "ecto.setup": ["ecto.create", "ecto.migrate", "run priv/repo/seeds.exs"],
      "ecto.reset": ["ecto.drop", "ecto.setup"],
      test: ["ecto.create --quiet", "ecto.migrate --quiet", "test"]
    ]
  end
end
