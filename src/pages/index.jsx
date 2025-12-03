import Layout from "./Layout.jsx";

import MemberDashboard from "./MemberDashboard";

import MemberEvents from "./MemberEvents";

import MemberLectures from "./MemberLectures";

import MemberPrayerTimes from "./MemberPrayerTimes";

import MemberAppointments from "./MemberAppointments";

import MemberInbox from "./MemberInbox";

import AdminDashboard from "./AdminDashboard";

import AdminEvents from "./AdminEvents";

import AdminAnnouncements from "./AdminAnnouncements";

import AdminLectures from "./AdminLectures";

import AdminUsers from "./AdminUsers";

import AdminPrayerTimes from "./AdminPrayerTimes";

import ImamDashboard from "./ImamDashboard";

import ImamAppointments from "./ImamAppointments";

import ImamInbox from "./ImamInbox";

import ImamLectures from "./ImamLectures";

import AdminAppointments from "./AdminAppointments";

import MemberProfile from "./MemberProfile";

import ImamProfile from "./ImamProfile";

import MainPage from "./MainPage";

import MemberForum from "./MemberForum";

import ForumTopic from "./ForumTopic";

import MemberVolunteering from "./MemberVolunteering";

import ImamHalaqa from "./ImamHalaqa";

import MemberHalaqa from "./MemberHalaqa";

import AdminVolunteering from "./AdminVolunteering";

import ImamVolunteering from "./ImamVolunteering";

import ImamEvents from "./ImamEvents";

import AdminHalaqa from "./AdminHalaqa";

import CommunityChat from "./CommunityChat";

import Leaderboards from "./Leaderboards";

import AdminVolunteerDashboard from "./AdminVolunteerDashboard";

import AdminSettings from "./AdminSettings";

import Help from "./Help";

import AdvancedSearch from "./AdvancedSearch";

import Analytics from "./Analytics";

import MemberFeedback from "./MemberFeedback";

import AdminFeedback from "./AdminFeedback";

import AdminAssessments from "./AdminAssessments";

import FStaffDashboard from "./FStaffDashboard";

import ImamPrayerTimes from "./ImamPrayerTimes";

import QuranReader from "./QuranReader";

import ProductionReadiness from "./ProductionReadiness";

import FStaffHalaqa from "./FStaffHalaqa";

import FStaffEvents from "./FStaffEvents";

import FStaffForum from "./FStaffForum";

import FStaffVolunteering from "./FStaffVolunteering";

import FemaleMemberDashboard from "./FemaleMemberDashboard";

import ParentPortal from "./ParentPortal";

import MemberAnnouncements from "./MemberAnnouncements";

import AdminForum from "./AdminForum";
import Login from "./Login";
import VerifyEmail from "./VerifyEmail";

import { BrowserRouter as Router, Route, Routes, useLocation } from "react-router-dom";

const PAGES = {
    
    Login: Login,
    
    Signup: Login,
    VerifyEmail: VerifyEmail,
    
    MemberDashboard: MemberDashboard,
    
    MemberEvents: MemberEvents,
    
    MemberLectures: MemberLectures,
    
    MemberPrayerTimes: MemberPrayerTimes,
    
    MemberAppointments: MemberAppointments,
    
    MemberInbox: MemberInbox,
    
    AdminDashboard: AdminDashboard,
    
    AdminEvents: AdminEvents,
    
    AdminAnnouncements: AdminAnnouncements,
    
    AdminLectures: AdminLectures,
    
    AdminUsers: AdminUsers,
    
    AdminPrayerTimes: AdminPrayerTimes,
    
    ImamDashboard: ImamDashboard,
    
    ImamAppointments: ImamAppointments,
    
    ImamInbox: ImamInbox,
    
    ImamLectures: ImamLectures,
    
    AdminAppointments: AdminAppointments,
    
    MemberProfile: MemberProfile,
    
    ImamProfile: ImamProfile,
    
    MainPage: MainPage,
    
    MemberForum: MemberForum,
    
    ForumTopic: ForumTopic,
    
    MemberVolunteering: MemberVolunteering,
    
    ImamHalaqa: ImamHalaqa,
    
    MemberHalaqa: MemberHalaqa,
    
    AdminVolunteering: AdminVolunteering,
    
    ImamVolunteering: ImamVolunteering,
    
    ImamEvents: ImamEvents,
    
    AdminHalaqa: AdminHalaqa,
    
    CommunityChat: CommunityChat,
    
    Leaderboards: Leaderboards,
    
    AdminVolunteerDashboard: AdminVolunteerDashboard,
    
    AdminSettings: AdminSettings,
    
    Help: Help,
    
    AdvancedSearch: AdvancedSearch,
    
    Analytics: Analytics,
    
    MemberFeedback: MemberFeedback,
    
    AdminFeedback: AdminFeedback,
    
    AdminAssessments: AdminAssessments,
    
    FStaffDashboard: FStaffDashboard,
    
    ImamPrayerTimes: ImamPrayerTimes,
    
    QuranReader: QuranReader,
    
    ProductionReadiness: ProductionReadiness,
    
    FStaffHalaqa: FStaffHalaqa,
    
    FStaffEvents: FStaffEvents,
    
    FStaffForum: FStaffForum,
    
    FStaffVolunteering: FStaffVolunteering,
    
    FemaleMemberDashboard: FemaleMemberDashboard,
    
    ParentPortal: ParentPortal,
    
    MemberAnnouncements: MemberAnnouncements,
    
    AdminForum: AdminForum,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<MainPage />} />
                
                <Route path="/login" element={<Login />} />
                
                <Route path="/signup" element={<Login />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                
                
                <Route path="/MemberDashboard" element={<MemberDashboard />} />
                
                <Route path="/MemberEvents" element={<MemberEvents />} />
                
                <Route path="/MemberLectures" element={<MemberLectures />} />
                
                <Route path="/MemberPrayerTimes" element={<MemberPrayerTimes />} />
                
                <Route path="/MemberAppointments" element={<MemberAppointments />} />
                
                <Route path="/MemberInbox" element={<MemberInbox />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/AdminEvents" element={<AdminEvents />} />
                
                <Route path="/AdminAnnouncements" element={<AdminAnnouncements />} />
                
                <Route path="/AdminLectures" element={<AdminLectures />} />
                
                <Route path="/AdminUsers" element={<AdminUsers />} />
                
                <Route path="/AdminPrayerTimes" element={<AdminPrayerTimes />} />
                
                <Route path="/ImamDashboard" element={<ImamDashboard />} />
                
                <Route path="/ImamAppointments" element={<ImamAppointments />} />
                
                <Route path="/ImamInbox" element={<ImamInbox />} />
                
                <Route path="/ImamLectures" element={<ImamLectures />} />
                
                <Route path="/AdminAppointments" element={<AdminAppointments />} />
                
                <Route path="/MemberProfile" element={<MemberProfile />} />
                
                <Route path="/ImamProfile" element={<ImamProfile />} />
                
                <Route path="/MainPage" element={<MainPage />} />
                
                <Route path="/MemberForum" element={<MemberForum />} />
                
                <Route path="/ForumTopic" element={<ForumTopic />} />
                
                <Route path="/MemberVolunteering" element={<MemberVolunteering />} />
                
                <Route path="/ImamHalaqa" element={<ImamHalaqa />} />
                
                <Route path="/MemberHalaqa" element={<MemberHalaqa />} />
                
                <Route path="/AdminVolunteering" element={<AdminVolunteering />} />
                
                <Route path="/ImamVolunteering" element={<ImamVolunteering />} />
                
                <Route path="/ImamEvents" element={<ImamEvents />} />
                
                <Route path="/AdminHalaqa" element={<AdminHalaqa />} />
                
                <Route path="/CommunityChat" element={<CommunityChat />} />
                
                <Route path="/Leaderboards" element={<Leaderboards />} />
                
                <Route path="/AdminVolunteerDashboard" element={<AdminVolunteerDashboard />} />
                
                <Route path="/AdminSettings" element={<AdminSettings />} />
                
                <Route path="/Help" element={<Help />} />
                
                <Route path="/AdvancedSearch" element={<AdvancedSearch />} />
                
                <Route path="/Analytics" element={<Analytics />} />
                
                <Route path="/MemberFeedback" element={<MemberFeedback />} />
                
                <Route path="/AdminFeedback" element={<AdminFeedback />} />
                
                <Route path="/AdminAssessments" element={<AdminAssessments />} />
                
                <Route path="/FStaffDashboard" element={<FStaffDashboard />} />
                <Route path="/ImamPrayerTimes" element={<ImamPrayerTimes />} />
                
                <Route path="/QuranReader" element={<QuranReader />} />
                
                <Route path="/ProductionReadiness" element={<ProductionReadiness />} />
                
                <Route path="/FStaffHalaqa" element={<FStaffHalaqa />} />
                
                <Route path="/FStaffEvents" element={<FStaffEvents />} />
                
                <Route path="/FStaffForum" element={<FStaffForum />} />
                
                <Route path="/FStaffVolunteering" element={<FStaffVolunteering />} />
                
                <Route path="/FemaleMemberDashboard" element={<FemaleMemberDashboard />} />
                
                <Route path="/ParentPortal" element={<ParentPortal />} />
                
                <Route path="/MemberAnnouncements" element={<MemberAnnouncements />} />
                
                <Route path="/AdminForum" element={<AdminForum />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}
