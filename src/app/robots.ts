import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {rules: {userAgent:"*", allow:"/", disallow:[
    "/api/", "/auth/", "/onboarding", "/dashboard", "/water", "/medicines", "/activity",
    "/family", "/caregivers", "/reminders", "/analytics", "/wearables", "/privacy", "/settings"
  ]}};
}
