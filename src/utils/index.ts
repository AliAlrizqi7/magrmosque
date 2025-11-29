


export function createPageUrl(pageName: string) {
    return '/' + pageName.toLowerCase().replace(/ /g, '-');
}

export function getDashboardPath(role?: string | null, gender?: string | null) {
    if (role === "admin") return "/AdminDashboard"
    if (role === "imam") return "/ImamDashboard"
    if (role === "staff" || role === "fstaff") return "/FStaffDashboard"
    if (gender === "female") return "/FemaleMemberDashboard"
    return "/MemberDashboard"
}
