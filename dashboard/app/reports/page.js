"use client";

import { useEffect, useState } from "react";
import { getAllReports, updateReportStatus } from "../../lib/reports";
import { sendAdminMessage } from "../../lib/users";
import Sidebar from "../../components/Sidebar";
import {
    AlertTriangle,
    CheckCircle,
    XCircle,
    Loader2,
    User,
    Users,
    MessageSquare,
    Clock,
    ExternalLink,
    Send,
    X
} from "lucide-react";

export default function ReportsPage() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    // Modal state
    const [messageModal, setMessageModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messageTitle, setMessageTitle] = useState("");
    const [messageBody, setMessageBody] = useState("");
    const [sending, setSending] = useState(false);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const data = await getAllReports();
            setReports(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleResolve = async (reportId, status) => {
        if (!confirm(`Voulez-vous marquer ce signalement comme ${status === 'resolved' ? 'résolu' : 'ignoré'} ?`)) return;
        setProcessingId(reportId);
        const result = await updateReportStatus(reportId, status);
        if (result.success) {
            setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: status } : r));
        } else {
            alert("Erreur: " + result.error);
        }
        setProcessingId(null);
    };

    const handleOpenReplyModal = (uid, name) => {
        setSelectedUser({ id: uid, name: name });
        setMessageTitle("Réponse suite à votre signalement");
        setMessageBody("");
        setMessageModal(true);
    };

    const handleSendMessage = async () => {
        if (!messageBody.trim()) return;

        setSending(true);
        const result = await sendAdminMessage(selectedUser.id, messageTitle, messageBody);

        if (result.success) {
            alert("Message envoyé avec succès !");
            setMessageModal(false);
        } else {
            alert("Erreur: " + result.error);
        }
        setSending(false);
    };

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="mb-8">
                    <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                        <AlertTriangle className="text-orange-500" size={32} />
                        Signalements & Litiges
                    </h2>
                    <p className="text-slate-500 mt-2">
                        Modérez les comportements signalés par les utilisateurs
                    </p>
                </header>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                    </div>
                ) : reports.length === 0 ? (
                    <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-300">
                        <CheckCircle className="mx-auto text-emerald-100 mb-4" size={64} />
                        <h3 className="text-xl font-semibold text-slate-900">Tout va bien !</h3>
                        <p className="text-slate-500 mt-2">Aucun signalement n'a été enregistré.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {reports.map((report) => (
                            <div key={report.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tight ${report.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' :
                                            report.status === 'dismissed' ? 'bg-slate-100 text-slate-500' : 'bg-orange-100 text-orange-700'
                                            }`}>
                                            {report.status || 'En attente'}
                                        </span>
                                        <span className="text-xs text-slate-400 flex items-center gap-1">
                                            <Clock size={12} />
                                            {report.createdAt ? new Date(report.createdAt.seconds * 1000).toLocaleString() : '-'}
                                        </span>
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            disabled={processingId === report.id}
                                            onClick={() => handleResolve(report.id, 'resolved')}
                                            className={`p-2 rounded-lg transition-colors border ${report.status === 'resolved'
                                                ? 'bg-emerald-600 text-white border-emerald-600'
                                                : 'text-emerald-600 hover:bg-emerald-50 border-emerald-50'
                                                }`}
                                            title="Résoudre"
                                        >
                                            <CheckCircle size={20} />
                                        </button>
                                        <button
                                            disabled={processingId === report.id}
                                            onClick={() => handleResolve(report.id, 'dismissed')}
                                            className={`p-2 rounded-lg transition-colors border ${report.status === 'dismissed'
                                                ? 'bg-slate-600 text-white border-slate-600'
                                                : 'text-slate-400 hover:bg-slate-100 border-slate-100'
                                                }`}
                                            title="Ignorer"
                                        >
                                            <XCircle size={20} />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div>
                                        <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                                            <AlertTriangle size={16} className="text-orange-500" />
                                            Détails du Signalement
                                        </h4>
                                        <div className="bg-slate-50 rounded-xl p-4">
                                            <p className="text-sm font-bold text-slate-700 mb-1">Motif : {report.reason}</p>
                                            <p className="text-sm text-slate-600 leading-relaxed italic">"{report.details || 'Aucun détail supplémentaire.'}"</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="flex items-center gap-2 text-sm">
                                                <User size={16} className="text-slate-400" />
                                                <span className="text-slate-500">Signaleur:</span>
                                                <span className="font-bold text-slate-900">{report.reporterName || report.reporterId}</span>
                                            </div>
                                            <button
                                                onClick={() => handleOpenReplyModal(report.reporterId, report.reporterName || "Utilisateur")}
                                                className="text-[#0CB7F2] hover:text-blue-700 p-1 rounded-md hover:bg-blue-50 transition-colors"
                                                title="Répondre au signaleur"
                                            >
                                                <MessageSquare size={16} />
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between p-3 bg-red-50 rounded-xl border border-red-100">
                                            <div className="flex items-center gap-2 text-sm text-red-700">
                                                <Users size={16} className="text-red-400" />
                                                <span className="font-medium text-red-500">Cible:</span>
                                                <span className="font-bold">{report.targetName || report.targetId}</span>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleOpenReplyModal(report.targetId, report.targetName || "Utilisateur")}
                                                    className="text-red-600 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
                                                    title="Contacter la cible"
                                                >
                                                    <MessageSquare size={16} />
                                                </button>
                                                {report.targetId && (
                                                    <button
                                                        onClick={() => window.location.href = `/users?search=${report.targetId}`}
                                                        className="text-red-600 hover:underline text-xs font-bold"
                                                    >
                                                        Voir profil
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Modal de Message */}
            {messageModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">Nouveau Message</h3>
                                <p className="text-sm text-slate-500 mt-1">
                                    À: <span className="font-semibold text-[#0CB7F2] text-base">{selectedUser?.name}</span>
                                </p>
                            </div>
                            <button
                                onClick={() => setMessageModal(false)}
                                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                            >
                                <X size={20} className="text-slate-500" />
                            </button>
                        </div>

                        <div className="p-8 space-y-6">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Sujet du message</label>
                                <input
                                    type="text"
                                    value={messageTitle}
                                    onChange={(e) => setMessageTitle(e.target.value)}
                                    placeholder="Ex: Réponse à votre signalement"
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Contenu du message</label>
                                <textarea
                                    rows={5}
                                    value={messageBody}
                                    onChange={(e) => setMessageBody(e.target.value)}
                                    placeholder="Écrivez votre message ici..."
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all resize-none"
                                ></textarea>
                            </div>

                            <button
                                onClick={handleSendMessage}
                                disabled={sending || !messageBody.trim()}
                                className="w-full bg-blue-600 hover:bg-[#0AA8E0] text-white font-bold py-4 rounded-xl shadow-lg shadow-[#0CB7F2]/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:shadow-none"
                            >
                                {sending ? (
                                    <Loader2 className="animate-spin" size={20} />
                                ) : (
                                    <>
                                        <Send size={20} />
                                        Envoyez la réponse
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
