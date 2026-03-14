"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import { Users, ClipboardList, ShieldCheck, TrendingUp, AlertTriangle, Wallet, DollarSign, Clock, CreditCard } from "lucide-react";
import { getDashboardStats, getRecentActivities } from "../lib/stats";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const { userData } = useAuth();
  const router = useRouter();
  const [data, setData] = useState({
    totalUsers: 0,
    totalTasks: 0,
    pendingVerifications: 0,
    totalRevenue: 0,
    totalVolume: 0,
    totalWithdrawalsAmount: 0,
    pendingPaymentsAmount: 0,
    pendingPayments: 0,
    growth: "0%"
  });
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userData) return; // Attendre que l'auth soit prête

    const fetchStats = async () => {
      try {
        const [stats, recentActions] = await Promise.all([
          getDashboardStats(),
          getRecentActivities()
        ]);
        setData(stats);
        setActivities(recentActions);
      } catch (error) {
        console.error("Error loading dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [userData]);

  const stats = [
    { label: "Utilisateurs", value: data.totalUsers, icon: Users, color: "#0CB7F2" },
    { label: "Tâches Créées", value: data.totalTasks, icon: ClipboardList, color: "#2DC653" },
    { label: "ID à Vérifier", value: data.pendingVerifications, icon: ShieldCheck, color: "#FFB800" },
    { label: "Volume Transigé", value: (data.totalVolume?.toLocaleString() || "0") + " F", icon: Wallet, color: "#8B5CF6" },
    { label: "Paiements en attente", value: (data.pendingPaymentsAmount?.toLocaleString() || "0") + " F", icon: Clock, color: "#F59E0B" },
    { label: "Commission (5%)", value: (data.totalRevenue?.toLocaleString() || "0") + " F", icon: DollarSign, color: "#0CB7F2" },
    { label: "Sorties (Retraits)", value: (data.totalWithdrawalsAmount?.toLocaleString() || "0") + " F", icon: TrendingUp, color: "#FF4D4D" },
  ];

  const formatDistanceToNow = (date) => {
    if (!date) return "À l'instant";
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return "Juste maintenant";
    if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-white">
      <Sidebar />

      <main className="ml-60 p-8">
        <header className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Bienvenue, {userData?.prenom || "Admin"} 👋</h2>
          <p className="text-gray-400 mt-1 text-sm">Voici ce qui se passe aujourd'hui sur TerangaJob.</p>
        </header>

        {/* Stats Wave — Clean cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 hover:border-gray-200 transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: stat.color + '12' }}
                >
                  <stat.icon className="w-5 h-5" style={{ color: stat.color }} strokeWidth={1.8} />
                </div>
              </div>
              <p className="text-gray-400 text-xs font-medium">{stat.label}</p>
              <h3 className="text-xl font-bold text-gray-900 mt-0.5">{stat.value}</h3>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Activités récentes */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-5">
              <h4 className="text-base font-bold text-gray-900">Récentes activités</h4>
              {loading && <div className="w-4 h-4 border-2 border-[#0CB7F2] border-t-transparent rounded-full animate-spin"></div>}
            </div>

            <div className="space-y-4">
              {activities.length > 0 ? (
                activities.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center ${activity.type === 'task' ? 'bg-green-50' :
                      activity.type === 'report' ? 'bg-orange-50' :
                        activity.type === 'withdrawal' ? 'bg-red-50' :
                          activity.type === 'payment' ? 'bg-blue-50' :
                            'bg-gray-50'
                      }`}>
                      {activity.type === 'task' ? <ClipboardList className="w-4 h-4 text-green-500" strokeWidth={1.8} /> :
                        activity.type === 'report' ? <AlertTriangle className="w-4 h-4 text-orange-500" strokeWidth={1.8} /> :
                          activity.type === 'withdrawal' ? <TrendingUp className="w-4 h-4 text-red-500" strokeWidth={1.8} /> :
                            activity.type === 'payment' ? <CreditCard className="w-4 h-4 text-[#0CB7F2]" strokeWidth={1.8} /> :
                              <Users className="w-4 h-4 text-gray-400" strokeWidth={1.8} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {activity.title} : <span className={
                          activity.type === 'report' ? 'text-orange-500' :
                            activity.type === 'withdrawal' ? 'text-red-500' :
                              'text-[#0CB7F2]'
                        }>{activity.user}</span>
                      </p>
                      <p className="text-xs text-gray-400">{formatDistanceToNow(activity.time)}</p>
                    </div>
                    <button
                      onClick={() => router.push(activity.type === 'withdrawal' ? "/withdrawals" : activity.type === 'payment' ? "/payments" : "/users")}
                      className="text-xs text-[#0CB7F2] font-semibold hover:underline"
                    >
                      Voir
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-sm text-center py-4">Aucune activité récente.</p>
              )}
            </div>
          </div>

          {/* Sidebar cards */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h4 className="text-base font-bold text-gray-900 mb-3">File de vérification</h4>
              <p className="text-sm text-gray-400 mb-4">
                {data.pendingVerifications > 0
                  ? `${data.pendingVerifications} pièce(s) d'identité attendent d'être validées.`
                  : "Aucune pièce d'identité en attente."}
              </p>
              <button
                onClick={() => router.push("/verifications")}
                className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-semibold hover:bg-gray-800 transition-all text-sm"
              >
                Traiter maintenant
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-base font-bold text-gray-900">Retraits</h4>
                {data.pendingWithdrawals > 0 && (
                  <span className="bg-red-50 text-red-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    EN ATTENTE
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400 mb-4">
                {data.pendingWithdrawals > 0
                  ? `${data.pendingWithdrawals} demande(s) de retrait doivent être traitées.`
                  : "Aucune demande de retrait en attente."}
              </p>
              <button
                onClick={() => router.push("/withdrawals")}
                className="w-full bg-red-500 text-white py-2.5 rounded-xl font-semibold hover:bg-red-600 transition-all text-sm"
              >
                Gérer les retraits
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-base font-bold text-gray-900">Paiements</h4>
                {data.pendingPayments > 0 && (
                  <span className="bg-[#E8F8FE] text-[#0CB7F2] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    EN ATTENTE
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400 mb-4">
                {data.pendingPayments > 0
                  ? `${data.pendingPayments} demande(s) de rechargement en attente.`
                  : "Aucune demande de paiement en attente."}
              </p>
              <button
                onClick={() => router.push("/payments")}
                className="w-full bg-[#0CB7F2] text-white py-2.5 rounded-xl font-semibold hover:bg-[#09A3D8] transition-all text-sm"
              >
                Gérer les paiements
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
