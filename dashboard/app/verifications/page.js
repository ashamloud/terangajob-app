"use client";

import { useEffect, useState } from "react";
import { getPendingVerifications, verifyUser } from "../../lib/users";
import Sidebar from "../../components/Sidebar";
import {
    ShieldCheck,
    Eye,
    CheckCircle,
    XCircle,
    Loader2,
    User,
    Calendar,
    MapPin
} from "lucide-react";

export default function VerificationsPage() {
    const [verifications, setVerifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [rejectReason, setRejectReason] = useState("");
    const [showRejectModal, setShowRejectModal] = useState(false);

    useEffect(() => {
        fetchVerifications();
    }, []);

    const fetchVerifications = async () => {
        setLoading(true);
        try {
            const data = await getPendingVerifications();
            setVerifications(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (uid, isApproved) => {
        if (!isApproved && !rejectReason) {
            setShowRejectModal(true);
            return;
        }

        setProcessing(true);
        const result = await verifyUser(uid, isApproved, rejectReason);
        if (result.success) {
            setSelectedUser(null);
            setShowRejectModal(false);
            setRejectReason("");
            fetchVerifications();
        } else {
            alert("Erreur: " + result.error);
        }
        setProcessing(false);
    };

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                            <ShieldCheck className="text-[#0CB7F2]" size={32} />
                            Vérifications d'identité
                        </h2>
                        <p className="text-slate-500 mt-2">
                            Gérez les demandes de validation de compte (Queue : {verifications.length})
                        </p>
                    </div>
                    <button
                        onClick={fetchVerifications}
                        className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                        title="Rafraîchir"
                    >
                        <Loader2 className={`${loading ? 'animate-spin' : ''} text-slate-400`} size={20} />
                    </button>
                </header>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                    </div>
                ) : verifications.length === 0 ? (
                    <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-300">
                        <ShieldCheck className="mx-auto text-slate-200 mb-4" size={64} />
                        <h3 className="text-xl font-semibold text-slate-900">Aucune demande en attente</h3>
                        <p className="text-slate-500 mt-2">Tous les utilisateurs sont à jour !</p>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-bottom border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Utilisateur</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Région</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date d'inscription</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {verifications.map((u) => (
                                    <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-[#0CB7F2] font-bold">
                                                    {u.prenom?.[0] || u.displayName?.[0] || "?"}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{u.prenom} {u.nom}</p>
                                                    <p className="text-xs text-slate-500">{u.email || u.phone}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-slate-600 flex items-center gap-1">
                                                <MapPin size={14} />
                                                {u.region}, {u.ville}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-slate-600 flex items-center gap-1">
                                                <Calendar size={14} />
                                                {u.createdAt ? new Date(u.createdAt.seconds * 1000).toLocaleDateString() : "-"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => setSelectedUser(u)}
                                                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ml-auto hover:bg-slate-800 transition-all"
                                            >
                                                <Eye size={16} />
                                                Examiner
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Modal d'examen */}
                {selectedUser && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                                <h3 className="text-xl font-bold text-slate-900">Examen du dossier : {selectedUser.prenom}</h3>
                                <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-slate-600">
                                    <XCircle size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Documents de Vérification</h4>
                                    <div className="space-y-4">
                                        {/* Recto */}
                                        <div>
                                            <p className="text-xs font-bold text-slate-500 mb-2">1. Pièce d'Identité (Recto)</p>
                                            <div className="aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                                <img
                                                    src={selectedUser.verificationDocuments?.idFront || selectedUser.identityDocumentURL}
                                                    className="w-full h-full object-contain"
                                                    alt="Recto"
                                                />
                                            </div>
                                        </div>

                                        {/* Verso */}
                                        {selectedUser.verificationDocuments?.idBack && (
                                            <div>
                                                <p className="text-xs font-bold text-slate-500 mb-2">2. Pièce d'Identité (Verso)</p>
                                                <div className="aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                                    <img
                                                        src={selectedUser.verificationDocuments.idBack}
                                                        className="w-full h-full object-contain"
                                                        alt="Verso"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* Selfie */}
                                        {selectedUser.verificationDocuments?.selfie && (
                                            <div>
                                                <p className="text-xs font-bold text-slate-500 mb-2">3. Selfie de contrôle</p>
                                                <div className="aspect-square w-48 mx-auto bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                                    <img
                                                        src={selectedUser.verificationDocuments.selfie}
                                                        className="w-full h-full object-cover"
                                                        alt="Selfie"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-4 text-center italic">Documents fournis par l'utilisateur pour validation</p>
                                </div>

                                <div className="space-y-6">
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Informations Profil</h4>
                                    <div className="bg-slate-50 rounded-2xl p-6 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <User className="text-slate-400" size={20} />
                                            <div>
                                                <p className="text-xs text-slate-500">Nom complet</p>
                                                <p className="font-bold text-slate-900">{selectedUser.prenom} {selectedUser.nom}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <MapPin className="text-slate-400" size={20} />
                                            <div>
                                                <p className="text-xs text-slate-500">Localisation</p>
                                                <p className="font-bold text-slate-900">{selectedUser.region}, {selectedUser.ville}</p>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 mb-1">Status Pro</p>
                                            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tight">
                                                {selectedUser.role}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="pt-8 border-t border-slate-100">
                                        <h4 className="text-sm font-bold text-slate-900 mb-4">Décision</h4>
                                        <div className="flex gap-4">
                                            <button
                                                disabled={processing}
                                                onClick={() => handleVerify(selectedUser.id, true)}
                                                className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
                                            >
                                                {processing ? <Loader2 className="animate-spin" /> : <CheckCircle size={20} />}
                                                Approuver
                                            </button>
                                            <button
                                                disabled={processing}
                                                onClick={() => setShowRejectModal(true)}
                                                className="flex-1 bg-red-50 text-red-600 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 transition-all border border-red-100 disabled:opacity-50"
                                            >
                                                <XCircle size={20} />
                                                Rejeter
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal de Rejet (Ajustement motif) */}
                {showRejectModal && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
                            <h3 className="text-xl font-bold text-slate-900 mb-4">Motif du rejet</h3>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Ex: Image floue, document expiré..."
                                className="w-full h-32 p-4 bg-slate-50 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all mb-6"
                            />
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowRejectModal(false)}
                                    className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold"
                                >
                                    Annuler
                                </button>
                                <button
                                    disabled={!rejectReason || processing}
                                    onClick={() => handleVerify(selectedUser.id, false)}
                                    className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold disabled:opacity-50"
                                >
                                    Confirmer le rejet
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
