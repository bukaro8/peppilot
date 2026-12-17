ALTER TABLE "injection_record" DROP CONSTRAINT "injection_record_site_check";--> statement-breakpoint
ALTER TABLE "member_injection_site_preference" DROP CONSTRAINT "member_injection_site_preference_site_check";--> statement-breakpoint
ALTER TABLE "member_injection_site_preference" ADD COLUMN "is_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "injection_record" ADD CONSTRAINT "injection_record_site_check" CHECK ("injection_record"."injection_site_id" is null or "injection_record"."injection_site_id" in (
        'abdomen_left_upper', 'abdomen_left_lower', 'abdomen_right_upper', 'abdomen_right_lower',
        'love_handle_left', 'love_handle_right',
        'thigh_left_upper', 'thigh_left_lower', 'thigh_right_upper', 'thigh_right_lower',
        'upper_arm_left', 'upper_arm_right', 'upper_buttock_left', 'upper_buttock_right', 'chest_left', 'chest_right'
      ));--> statement-breakpoint
ALTER TABLE "member_injection_site_preference" ADD CONSTRAINT "member_injection_site_preference_site_check" CHECK ("member_injection_site_preference"."injection_site_id" in (
        'abdomen_left_upper', 'abdomen_left_lower', 'abdomen_right_upper', 'abdomen_right_lower',
        'love_handle_left', 'love_handle_right',
        'thigh_left_upper', 'thigh_left_lower', 'thigh_right_upper', 'thigh_right_lower',
        'upper_arm_left', 'upper_arm_right', 'upper_buttock_left', 'upper_buttock_right', 'chest_left', 'chest_right'
      ));