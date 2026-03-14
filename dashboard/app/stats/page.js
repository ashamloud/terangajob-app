"use client";

import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    Users,
    ClipboardList,
    Wallet,
    Loader2
} from "lucide-react";
import { getDashboardStats, getRegionStats } from "../../lib/stats";
import { useAuth } from "../../context/AuthContext";

export default function StatsPage() {
    const { userData } = useAuth();
    const [stats, setStats] = useState({
        usersCount: 0,
        tasksCount: 0,
        reportsCount: 0,
        revenue: "0 FCFA"
    });
    const [regions, setRegions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userData) return;
        fetchStats();
    }, [userData]);

    const fetchStats = async () => {
        setLoading(true);
        try {
            const [data, regionData] = await Promise.all([
                getDashboardStats(),
                getRegionStats()
            ]);

            setStats({
                usersCount: data.totalUsers,
                tasksCount: data.totalTasks,
                reportsCount: data.totalReports,
                revenue: data.totalRevenue.toLocaleString() + " FCFA",
                volume: data.totalVolume.toLocaleString() + " FCFA"
            });
            setRegions(regionData);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const chartData = [
        { label: "Utilisateurs", current: stats.usersCount, lastMonth: Math.floor(stats.usersCount * 0.8), trend: "+20%" },
        { label: "Tâches", current: stats.tasksCount, lastMonth: Math.floor(stats.tasksCount * 0.7), trend: "+30%" },
        { label: "Signalements", current: stats.reportsCount, lastMonth: stats.reportsCount + 2, trend: "-10%" },
    ];

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="mb-10">
                    <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                        <BarChart3 className="text-[#0CB7F2]" size={32} />
                        Statistiques & Croissance
                    </h2>
                    <p className="text-slate-500 mt-2">Suivez l'évolution de la plateforme TerangaJob en temps réel.</p>
                </header>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                    </div>
                ) : (
                    <div className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <StatCard title="Total Utilisateurs" value={stats.usersCount} icon={Users} color="bg-blue-600" />
                            <StatCard title="Tâches Créées" value={stats.tasksCount} icon={ClipboardList} color="bg-emerald-600" />
                            <StatCard title="Volume Transigé" value={stats.volume} icon={Wallet} color="bg-purple-600" />
                            <StatCard title="Revenu Commission (5%)" value={stats.revenue} icon={TrendingUp} color="bg-blue-600" />
                        </div>

                        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
                            <h3 className="text-xl font-bold text-slate-900 mb-8">Analyse Comparative (vs Mois Dernier)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                {chartData.map((item, i) => (
                                    <div key={i} className="space-y-4">
                                        <div className="flex justify-between items-end">
                                            <p className="text-sm font-bold text-slate-500">{item.label}</p>
                                            <span className={`flex items-center text-sm font-bold ${item.trend.startsWith('+') ? 'text-emerald-500' : 'text-red-500'}`}>
                                                {item.trend.startsWith('+') ? <TrendingUp size={16} className="mr-1" /> : <TrendingDown size={16} className="mr-1" />}
                                                {item.trend}
                                            </span>
                                        </div>
                                        <div className="h-4 bg-slate-100 rounded-full overflow-hidden flex">
                                            <div
                                                className={`h-full ${item.trend.startsWith('+') ? 'bg-emerald-500' : 'bg-red-500'}`}
                                                style={{ width: '70%' }}
                                            ></div>
                                        </div>
                                        <p className="text-xs text-slate-400 font-medium">{item.current} ce mois-ci vs {item.lastMonth} le mois dernier</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
                                <h3 className="text-xl font-bold text-slate-900 mb-6">Top Régions</h3>
                                <div className="space-y-4">
                                    {regions.length > 0 ? regions.slice(0, 5).map((region, i) => (
                                        <div key={i} className="space-y-2">
                                            <div className="flex justify-between text-sm">
                                                <span className="font-bold text-slate-700">{region.name}</span>
                                                <span className="text-slate-500">{region.percentage}% ({region.count})</span>
                                            </div>
                                            <div className="h-2 bg-slate-50 rounded-full overflow-hidden">
                                                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${region.percentage}%` }}></div>
                                            </div>
                                        </div>
                                    )) : (
                                        <p className="text-slate-400 text-sm italic">Aucune donnée géographique disponible.</p>
                                    )}
                                </div>
                            </div>

                            <div className="bg-slate-900 rounded-3xl shadow-xl p-8 text-white relative overflow-hidden group">
                                <div className="relative z-10">
                                    <h3 className="text-xl font-bold mb-4">Objectif de croissance</h3>
                                    <p className="text-slate-400 text-sm mb-8 leading-relaxed italic">
                                        "TerangaJob ambitionne de devenir la plateforme n°1 au Sénégal. Atteindre les 100,000 utilisateurs d'ici fin 2026."
                                    </p>
                                    <div className="flex items-center gap-4">
                                        <div className="flex-1">
                                            <p className="text-3xl font-black text-blue-400">1.2%</p>
                                            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Atteint</p>
                                        </div>
                                        <div className="w-px h-12 bg-slate-800"></div>
                                        <div className="flex-1">
                                            <p className="text-3xl font-black text-blue-400">+500</p>
                                            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Nouveaux / mois</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl group-hover:bg-blue-600/20 transition-all duration-1000"></div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

function StatCard({ title, value, icon: Icon, color }) {
    return (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:scale-[1.02] transition-transform duration-300">
            <div className="flex items-center justify-between mb-4">
                <div className={`${color} p-4 rounded-2xl shadow-lg shadow-blue-900/10`}>
                    <Icon className="text-white w-6 h-6" />
                </div>
            </div>
            <p className="text-slate-500 text-sm font-semibold">{title}</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{value}</h3>
        </div>
    );
}
