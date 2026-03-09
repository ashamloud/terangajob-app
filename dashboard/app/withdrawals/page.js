"use client";

import { useEffect, useState } from "react";
import { getAllWithdrawals, updateWithdrawalStatus } from "../../lib/withdrawals";
import Sidebar from "../../components/Sidebar";
import {
    CreditCard,
    Search,
    Clock,
    CheckCircle2,
    XCircle,
    ArrowRightLeft,
    Loader2,
    Phone,
    User,
    Calendar,
    Wallet,
    RefreshCcw,
    X
} from "lucide-react";

export default function WithdrawalsPage() {
    const [withdrawals, setWithdrawals] = useState([]);
    const [filteredWithdrawals, setFilteredWithdrawals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [processingId, setProcessingId] = useState(null);
    const [statusFilter, setStatusFilter] = useState("all");

    // Rejection Modal
    const [rejectionModal, setRejectionModal] = useState(false);
    const [selectedWithdrawal, setSelectedWithdrawal] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");

    useEffect(() => {
        fetchWithdrawals();
    }, []);

    useEffect(() => {
        const results = withdrawals.filter(w => {
            const userName = (w.userName || "").toLowerCase();
            const phoneNumber = String(w.phoneNumber || "");
            const searchQuery = (search || "").toLowerCase();

            const matchesSearch =
                userName.includes(searchQuery) ||
                phoneNumber.includes(searchQuery);
            const matchesStatus = statusFilter === "all" || w.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
        setFilteredWithdrawals(results);
    }, [search, statusFilter, withdrawals]);

    const fetchWithdrawals = async () => {
        setLoading(true);
        try {
            const data = await getAllWithdrawals();
            setWithdrawals(data);
            setFilteredWithdrawals(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id) => {
        if (!confirm("Avez-vous bien effectué le transfert d'argent ? Cette action est irréversible.")) return;

        setProcessingId(id);
        console.log(`[WithdrawalsPage] Approving withdrawal ${id}...`);
        try {
            const result = await updateWithdrawalStatus(id, 'completed');
            if (result.success) {
                console.log(`[WithdrawalsPage] Withdrawal ${id} approved successfully`);
                setWithdrawals(prev => prev.map(w => w.id === id ? { ...w, status: 'completed' } : w));
            } else {
                console.error(`[WithdrawalsPage] Error approving withdrawal ${id}:`, result.error);
                alert("Erreur lors de la validation : " + (result.error || "Erreur inconnue"));
            }
        } catch (error) {
            console.error(`[WithdrawalsPage] Exception in handleApprove:`, error);
            alert("Une erreur inattendue est survenue : " + error.message);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async () => {
        if (!rejectionReason.trim()) return;

        setProcessingId(selectedWithdrawal.id);
        console.log(`[WithdrawalsPage] Rejecting withdrawal ${selectedWithdrawal.id}...`);
        try {
            const result = await updateWithdrawalStatus(selectedWithdrawal.id, 'rejected', rejectionReason);
            if (result.success) {
                console.log(`[WithdrawalsPage] Withdrawal ${selectedWithdrawal.id} rejected successfully`);
                setWithdrawals(prev => prev.map(w => w.id === selectedWithdrawal.id ? { ...w, status: 'rejected', rejectionReason } : w));
                setRejectionModal(false);
                setRejectionReason("");
            } else {
                console.error(`[WithdrawalsPage] Error rejecting withdrawal ${selectedWithdrawal.id}:`, result.error);
                alert("Erreur lors du rejet : " + (result.error || "Erreur inconnue"));
            }
        } catch (error) {
            console.error(`[WithdrawalsPage] Exception in handleReject:`, error);
            alert("Une erreur inattendue est survenue : " + error.message);
        } finally {
            setProcessingId(null);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending':
                return <span className="flex items-center gap-1.5 text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-100 uppercase tracking-tight"><Clock size={14} /> En attente</span>;
            case 'completed':
                return <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 uppercase tracking-tight"><CheckCircle2 size={14} /> Payé</span>;
            case 'rejected':
                return <span className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-lg border border-red-100 uppercase tracking-tight"><XCircle size={14} /> Rejeté</span>;
            default:
                return status;
        }
    };

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="flex justify-between items-end mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                            <CreditCard className="text-[#0CB7F2]" size={32} />
                            Gestion des Retraits
                        </h2>
                        <p className="text-slate-500 mt-2">
                            Validez les demandes de transfert Wave et Orange Money ({withdrawals.length} total)
                        </p>
                    </div>

                    <div className="flex gap-4">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="bg-white px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-100"
                        >
                            <option value="all">Tous les statuts</option>
                            <option value="pending">En attente</option>
                            <option value="completed">Terminés</option>
                            <option value="rejected">Rejetés</option>
                        </select>
                        <div className="relative w-64">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Rechercher nom ou numéro..."
                                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>
                </header>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Utilisateur</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Montant</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Méthode & Numéro</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Statut</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredWithdrawals.map((w) => (
                                    <tr key={w.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                                                    <User size={20} />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{w.userName}</p>
                                                    <p className="text-xs text-slate-500">{w.userEmail || "Pas d'email"}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="font-bold text-lg text-slate-900">{w.amount?.toLocaleString()} FCFA</p>
                                            <p className="text-[10px] text-slate-400 font-mono tracking-tighter">REF: {w.id.toUpperCase()}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 mb-1">
                                                <div className={`w-2 h-2 rounded-full ${w.method === 'wave' ? 'bg-blue-400' : 'bg-orange-400'}`}></div>
                                                <span className="font-bold text-xs uppercase text-slate-700">{w.method}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                                <Phone size={14} className="text-slate-400" />
                                                {w.phoneNumber}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            <div className="flex items-center gap-2">
                                                <Calendar size={14} />
                                                {w.createdAt?.toDate ? w.createdAt.toDate().toLocaleDateString() : 'En attente'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {getStatusBadge(w.status)}
                                            {w.rejectionReason && (
                                                <p className="text-[10px] text-red-400 italic mt-1 max-w-[150px] truncate" title={w.rejectionReason}>
                                                    Raison: {w.rejectionReason}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {w.status === 'pending' ? (
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        disabled={processingId === w.id}
                                                        onClick={() => {
                                                            setSelectedWithdrawal(w);
                                                            setRejectionModal(true);
                                                        }}
                                                        className="px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 font-bold text-xs transition-all border border-red-100 shadow-sm"
                                                    >
                                                        Rejeter
                                                    </button>
                                                    <button
                                                        disabled={processingId === w.id}
                                                        onClick={() => handleApprove(w.id)}
                                                        className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center gap-2"
                                                    >
                                                        {processingId === w.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                                        Confirmer Paiement
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400 italic">Traité</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredWithdrawals.length === 0 && (
                            <div className="p-16 text-center">
                                <CreditCard size={48} className="mx-auto text-slate-200 mb-4" />
                                <p className="text-slate-500 italic">Aucune demande trouvée.</p>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Modal Rejet */}
            {rejectionModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-slate-900">Rejeter la demande</h3>
                            <button onClick={() => setRejectionModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                                <X size={20} className="text-slate-500" />
                            </button>
                        </div>
                        <div className="p-8">
                            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 mb-6">
                                <p className="text-red-700 text-sm flex gap-2">
                                    <ArrowRightLeft size={18} />
                                    <span>L'utilisateur sera <strong>automatiquement remboursé</strong> de <strong>{selectedWithdrawal?.amount?.toLocaleString()} FCFA</strong>.</span>
                                </p>
                            </div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Raison du rejet</label>
                            <textarea
                                rows={4}
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                placeholder="Numéro invalide, fonds suspects, etc..."
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 transition-all resize-none"
                            ></textarea>
                            <div className="flex gap-4 mt-8">
                                <button onClick={() => setRejectionModal(false)} className="flex-1 px-6 py-4 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-all">Annuler</button>
                                <button
                                    disabled={!rejectionReason.trim() || processingId}
                                    onClick={handleReject}
                                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-red-100 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                >
                                    {processingId ? <Loader2 size={18} className="animate-spin" /> : "Confirmer le Rejet"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
