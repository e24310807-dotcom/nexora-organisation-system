export default function TeamMember({
  name = "Maya Thompson",
  role = "Team lead",
  initials,
  avatarSrc,
  avatarAlt,
  avatarBackground = "#E8E2FF",
  avatarColor = "#5b4bff",
  className = "",
}) {
  const fallbackInitials = initials ?? name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");

  return (
    <div className={`team-member-row ${className}`.trim()}>
      <span
        className="team-member-row-avatar"
        aria-hidden={avatarSrc ? undefined : "true"}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flex: "0 0 28px",
          width: 28,
          height: 28,
          minWidth: 28,
          minHeight: 28,
          boxSizing: "border-box",
          borderRadius: 8,
          backgroundColor: avatarBackground,
          color: avatarColor,
          boxShadow: "inset 0 0 0 1px #d8ceff",
        }}
      >
        {avatarSrc ? (
          <img
            className="team-member-row-image"
            src={avatarSrc}
            alt={avatarAlt ?? `${name} avatar`}
          />
        ) : (
          fallbackInitials || "?"
        )}
      </span>
      <span className="team-member-row-copy">
        <span className="team-member-row-name">{name}</span>
        <span className="team-member-row-role">{role}</span>
      </span>
    </div>
  );
}
