"use client";

import { useAuth } from "../context/AuthContext";
import {
    Users,
    ClipboardList,
    ShieldCheck,
    BarChart3,
    LogOut,
    LayoutDashboard,
    AlertTriangle,
    CreditCard,
    MessageSquare,
    Settings,
    Newspaper,
    Wallet,
    Send,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
    const { logout, userData } = useAuth();
    const pathname = usePathname();

    const menuItems = [
        { name: "Dashboard", icon: LayoutDashboard, path: "/" },
        { name: "Utilisateurs", icon: Users, path: "/users" },
        { name: "Tâches", icon: ClipboardList, path: "/tasks" },
        { name: "Vérifications", icon: ShieldCheck, path: "/verifications" },
        { name: "Retraits", icon: Wallet, path: "/withdrawals" },
        { name: "Paiements", icon: CreditCard, path: "/payments" },
        { name: "Signalements", icon: AlertTriangle, path: "/reports" },
        { name: "News & Annonces", icon: Newspaper, path: "/news" },
        { name: "Messages", icon: Send, path: "/messages" },
        { name: "Statistiques", icon: BarChart3, path: "/stats" },
        { name: "Configuration", icon: Settings, path: "/settings" },
    ];

    return (
        <div className="w-60 bg-white h-screen fixed left-0 top-0 text-gray-500 flex flex-col border-r border-gray-100 overflow-y-auto">
            {/* Logo */}
            <div className="p-5 pb-2">
                <h1 className="text-gray-900 text-lg font-bold flex items-center gap-2.5">
                    <div className="w-8 h-8 bg-[#0CB7F2] rounded-xl flex items-center justify-center text-white font-bold text-sm">T</div>
                    TerangaJob
                </h1>
                <p className="text-[11px] text-gray-400 mt-0.5 ml-[42px]">Administration</p>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 space-y-0.5 mt-3">
                {menuItems.map((item) => {
                    const isActive = pathname === item.path;
                    return (
                        <Link
                            key={item.path}
                            href={item.path}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-[13px] ${isActive
                                ? "bg-[#E8F7FE] text-[#0CB7F2] font-semibold"
                                : "hover:bg-gray-50 text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <item.icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                            <span>{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="p-3 border-t border-gray-100 space-y-2">
                <div className="px-3 py-2.5 bg-gray-50 rounded-xl">
                    <p className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider mb-0.5">Session</p>
                    <p className="text-sm font-semibold text-gray-800 truncate">{userData?.prenom || "Admin"}</p>
                </div>

                <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-red-400 hover:bg-red-50 hover:text-red-500 rounded-xl transition-all text-[13px]"
                >
                    <LogOut size={18} strokeWidth={1.8} />
                    <span>Déconnexion</span>
                </button>
            </div>
        </div>
    );
}
