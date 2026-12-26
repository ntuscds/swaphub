export const ALLOWED_DOMAINS = ["@ntu.edu.sg", "@e.ntu.edu.sg"];

export function isAllowedUsername(_username: string) {
  const username = _username.trim();
  if (!/^[a-zA-Z0-9 _-]+$/.test(username)) {
    return {
      type: "error" as const,
      message: "Username must be alphanumeric and not empty.",
    };
  }
  if (username.length === 0) {
    return {
      type: "error" as const,
      message: "Username must not be empty.",
    };
  }
  // Must be less than 24 characters.
  if (username.length > 24) {
    return {
      type: "error" as const,
      message: "Username must be <= 24 characters.",
    };
  }

  return {
    type: "success" as const,
    username,
  };
}

export function getDefaultUsername(username: string) {
  // Make sure it's alphanumeric and not empty.
  username = username.replace(/[^a-zA-Z0-9 _-]/g, "");
  // Truncate to 24 characters.
  username = username.slice(0, 24);
  // Trim whitespace.
  username = username.trim();
  return username;
}

export function getProfileInitials(username: string) {
  const parts = username.match(/[a-z0-9]+/gi);
  if (!parts) return null;
  return parts.slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

// Keep the same avatar across themes, even when remote images are unavailable.
const avatarColors = ["#4545d8", "#056b5d", "#6241b3", "#235499", "#9b385d"];

export function getProfileImageUrl(username: string) {
  let color = 0;
  for (const char of username) {
    color = (color * 31 + char.charCodeAt(0)) % avatarColors.length;
  }
  const initials = getProfileInitials(username) ?? "?";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" fill="${avatarColors[color]}"/>
    <text x="32" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="600" font-size="25" fill="white">${initials}</text>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
