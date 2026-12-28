CREATE TABLE "slack_connections" (
	"user_id" text PRIMARY KEY NOT NULL,
	"encrypted_tokens" text,
	"tokens_fingerprint" text,
	"encrypted_authorization_server_information" text,
	"encrypted_code_verifier" text,
	"oauth_state" text,
	"connected_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "slack_connections" ADD CONSTRAINT "slack_connections_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;