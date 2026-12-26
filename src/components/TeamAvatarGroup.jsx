export default function TeamAvatarGroup({
  members = [],
  maxVisible = 3,
  additionalCount,
  className = "",
  label = "Team members",
}) {
  const visibleMembers = members.slice(0, Math.max(0, maxVisible));
  const remainingCount = Math.max(
    0,
    additionalCount ?? members.length - visibleMembers.length,
  );

  return (
    <div className={`team-avatar-group ${className}`.trim()} aria-label={label}>
      <div className="team-avatar-stack" aria-hidden="true">
        {visibleMembers.map((member, index) => {
          const initials = member.initials || member.name
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("") || "?";

          return member.avatarSrc ? (
            <img
              key={member.id ?? `${member.name}-${index}`}
              className="team-avatar-group-item"
              src={member.avatarSrc}
              alt=""
              title={member.name}
              style={{ zIndex: visibleMembers.length - index }}
            />
          ) : (
            <span
              key={member.id ?? `${member.name}-${index}`}
              className="team-avatar-group-item"
              title={member.name}
              style={{
                zIndex: visibleMembers.length - index,
                backgroundColor: member.avatarBackground || "#f0edff",
                color: member.avatarColor || "#5b4bff",
              }}
            >
              {initials}
            </span>
          );
        })}
        {remainingCount > 0 && (
          <span className="team-avatar-group-overflow">+{remainingCount}</span>
        )}
      </div>
      <span className="sr-only">
        {members.map((member) => member.name).filter(Boolean).join(", ")}
      </span>
    </div>
  );
}
