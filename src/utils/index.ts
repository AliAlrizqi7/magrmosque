


export function createPageUrl(pageName: string) {
    return '/' + pageName.toLowerCase().replace(/ /g, '-');
}

export function getDashboardPath(role?: string | null, gender?: string | null) {
    const r = (role || "").toLowerCase()
    if (r === "admin") return "/AdminDashboard"
    if (r === "imam") return "/ImamDashboard"
    if (r === "staff" || r === "fstaff") return "/FStaffDashboard"
    if (gender === "female") return "/FemaleMemberDashboard"
    return "/MemberDashboard"
}
