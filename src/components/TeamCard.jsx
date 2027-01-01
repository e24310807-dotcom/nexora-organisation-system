import {
    Rocket,
    MessagesSquare,
    HeartHandshake,
    Component,
    Workflow,
    Compass,
    MoreHorizontal,
    ArrowRight,
} from "lucide-react"
import TeamMember from "./TeamMember"
import TeamAvatarGroup from "./TeamAvatarGroup"

const teamIcons = {
    Rocket,
    MessagesSquare,
    HeartHandshake,
    Component,
    Workflow,
    Compass,
}

const defaultMembers = [
    { id: 1, name: "Maya Thompson", initials: "MT" },
    { id: 2, name: "Olivia Chen", initials: "OC" },
    { id: 3, name: "Sam Parker", initials: "SP" },
    { id: 4, name: "Jordan Lee", initials: "JL" },
    { id: 5, name: "Avery Kim", initials: "AK" },
    { id: 6, name: "Taylor Reed", initials: "TR" },
    { id: 7, name: "Morgan Diaz", initials: "MD" },
    { id: 8, name: "Riley Chen", initials: "RC" },
    { id: 9, name: "Casey Morgan", initials: "CM" },
    { id: 10, name: "Jamie Brooks", initials: "JB" },
    { id: 11, name: "Drew Wilson", initials: "DW" },
    { id: 12, name: "Robin Patel", initials: "RP" },
];

const TeamCard = ({
    status = "Active",
    title = "Product launch",
    description = "Bring the next Nexora release to market with a coordinated customer experience.",
    departments = ["Engineering", "Design", "Marketing"],
    leadName = "Maya Thompson",
    leadRole = "Team lead",
    leadInitials = "MT",
    leadAvatarSrc,
    icon = "Rocket",
    color = "#5B4CFA",
    members = defaultMembers,
    maxVisibleMembers = 3,
    totalMembers = members.length,
    additionalMembersCount = Math.max(0, totalMembers - members.length),
    onManageMembers,
    onMoreClick,
}) => {
    const TeamIcon = teamIcons[icon] || Rocket

    return (
        <div className="team-cards">
            <div className="team-card">
                <div className="team-status">
                    <div className="teamcard-icon">
                        <TeamIcon size={25} color={color} />
                    </div>

                    <div className={`teamscard-status status-${status.toLowerCase()}`}>
                        <span>{status}</span>
                    </div>

                    <button
                        className="teamcard-more"
                        type="button"
                        aria-label={`More options for ${title}`}
                        onClick={onMoreClick}
                    >
                        <MoreHorizontal size={18} />
                    </button>
                </div>

                <div className="tcm-details">
                    <h2 className="teamscard-header">{title}</h2>
                    <p className="teamscard-des">{description}</p>
                </div>

                <div className="related-departments-conatiner">
                    <p className="related-departments">
                        {Array.isArray(departments) ? departments.join(" · ") : departments}
                    </p>
                    <div className="team-avatar">
                    <TeamMember
                        name={leadName}
                        role={leadRole}
                        initials={leadInitials}
                        avatarSrc={leadAvatarSrc}
                    />
                    </div>
                </div>

                <div className="team-card-members">
                    <TeamAvatarGroup
                        members={members}
                        maxVisible={maxVisibleMembers}
                        additionalCount={additionalMembersCount}
                    />
                    <button
                        className="teamcard-manage-members"
                        type="button"
                        onClick={onManageMembers}
                    >
                        Manage members <ArrowRight size={15} aria-hidden="true" />
                    </button>
                </div>
                <p className="teamcard-member-count">{totalMembers} members</p>
            </div>
        </div>
    )
}

export default TeamCard