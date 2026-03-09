"use client";

import { useEffect, useState } from "react";
import { getAllUsers, toggleUserStatus, adjustWalletBalance } from "../../lib/users";
import Sidebar from "../../components/Sidebar";
import {
    Users,
    Search,
    MoreVertical,
    Shield,
    ShieldAlert,
    ShieldCheck,
    Mail,
    Phone,
    Ban,
    Unlock,
    Loader2,
    CheckCircle2,
    MessageSquare,
    Send,
    Wallet,
    X,
    Plus,
    Minus,
    Eye,
} from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { sendAdminMessage, broadcastAdminMessage } from "../../lib/users";

export default function UsersPage() {
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [processingId, setProcessingId] = useState(null);

    // Modal state
    const [messageModal, setMessageModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [isGlobal, setIsGlobal] = useState(false);
    const [messageTitle, setMessageTitle] = useState("");
    const [messageBody, setMessageBody] = useState("");
    const [sending, setSending] = useState(false);

    // Wallet modal
    const [walletModal, setWalletModal] = useState(false);
    const [walletUser, setWalletUser] = useState(null);
    const [walletAmount, setWalletAmount] = useState("");
    const [walletReason, setWalletReason] = useState("");
    const [walletType, setWalletType] = useState("credit"); // credit | debit
    const [adjustingWallet, setAdjustingWallet] = useState(false);

    // Details modal
    const [detailsModal, setDetailsModal] = useState(false);
    const [viewUser, setViewUser] = useState(null);

    const router = useRouter();
    const searchParams = useSearchParams();
    const urlSearch = searchParams.get("search");

    useEffect(() => {
        if (urlSearch) {
            setSearch(urlSearch);
        }
        fetchUsers();
    }, [urlSearch]);

    useEffect(() => {
        const results = users.filter(u =>
            (u.prenom + " " + u.nom).toLowerCase().includes(search.toLowerCase()) ||
            u.email?.toLowerCase().includes(search.toLowerCase()) ||
            u.phone?.includes(search)
        );
        setFilteredUsers(results);
    }, [search, users]);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const data = await getAllUsers();
            setUsers(data);
            setFilteredUsers(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (uid, currentIsBlocked) => {
        if (!confirm(`Voulez-vous vraiment ${currentIsBlocked ? "débloquer" : "bloquer"} cet utilisateur ?`)) return;

        setProcessingId(uid);
        const result = await toggleUserStatus(uid, !currentIsBlocked);
        if (result.success) {
            setUsers(prev => prev.map(u => u.id === uid ? { ...u, isBlocked: !currentIsBlocked } : u));
        } else {
            alert("Erreur: " + result.error);
        }
        setProcessingId(null);
    };

    const handleOpenMessageModal = (user = null) => {
        setSelectedUser(user);
        setIsGlobal(!user);
        setMessageTitle(user ? "Message de l'administration" : "📢 Annonce Globale");
        setMessageBody("");
        setMessageModal(true);
    };

    const handleSendMessage = async () => {
        if (!messageBody.trim()) return;

        setSending(true);
        let result;
        if (isGlobal) {
            result = await broadcastAdminMessage(messageTitle, messageBody);
        } else {
            result = await sendAdminMessage(selectedUser.id, messageTitle, messageBody);
        }

        if (result.success) {
            alert(isGlobal ? "Message global envoyé à tous !" : "Message envoyé avec succès !");
            setMessageModal(false);
        } else {
            alert("Erreur: " + result.error);
        }
        setSending(false);
    };

    const handleOpenWalletModal = (user) => {
        setWalletUser(user);
        setWalletAmount("");
        setWalletReason("");
        setWalletType("credit");
        setWalletModal(true);
    };

    const handleAdjustWallet = async () => {
        const amount = parseInt(walletAmount);
        if (!amount || amount <= 0) {
            alert("Veuillez entrer un montant valide.");
            return;
        }
        setAdjustingWallet(true);
        const finalAmount = walletType === "credit" ? amount : -amount;
        const result = await adjustWalletBalance(walletUser.id, finalAmount, walletReason);
        if (result.success) {
            alert(`${walletType === "credit" ? "Crédit" : "Débit"} de ${amount.toLocaleString()} F appliqué !`);
            setWalletModal(false);
            // Refresh user list
            setUsers(prev => prev.map(u =>
                u.id === walletUser.id
                    ? { ...u, walletBalance: (u.walletBalance || 0) + finalAmount }
                    : u
            ));
        } else {
            alert("Erreur: " + result.error);
        }
        setAdjustingWallet(false);
    };

    const handleOpenDetails = (user) => {
        setViewUser(user);
        setDetailsModal(true);
    };

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="flex justify-between items-end mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                            <Users className="text-[#0CB7F2]" size={32} />
                            Gestion des Utilisateurs
                        </h2>
                        <p className="text-slate-500 mt-2">
                            Consultez et gérez les comptes de la plateforme ({users.length} total)
                        </p>
                    </div>

                    <div className="relative w-80 flex gap-2">
                        <button
                            onClick={() => handleOpenMessageModal(null)}
                            className="bg-blue-600 hover:bg-[#0AA8E0] text-white px-4 py-3 rounded-xl flex items-center gap-2 font-bold whitespace-nowrap transition-all shadow-lg shadow-[#0CB7F2]/20"
                        >
                            <Send size={18} />
                            Message Global
                        </button>
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Rechercher..."
                                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                            />
                        </div>
                    </div>
                </header>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Utilisateur</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Contact</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Portefeuille</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Rôle</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Statut</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredUsers.map((u) => (
                                    <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="relative">
                                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg ${u.isBlocked ? 'bg-slate-100 text-slate-400' : 'bg-[#0CB7F2] text-white'}`}>
                                                        {u.prenom?.[0] || u.displayName?.[0] || "?"}
                                                    </div>
                                                    {u.isVerified && (
                                                        <div className="absolute -right-1 -bottom-1 bg-white rounded-full p-0.5">
                                                            <CheckCircle2 className="text-emerald-500" size={16} fill="currentColor" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className={`font-bold ${u.isBlocked ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{u.prenom} {u.nom}</p>
                                                    <p className="text-xs text-slate-500">ID: {u.id ? u.id.substring(0, 8) : "???"}...</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="space-y-1">
                                                {u.email && (
                                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                                        <Mail size={14} className="text-slate-400" />
                                                        <span className="truncate max-w-[120px]">{u.email}</span>
                                                    </div>
                                                )}
                                                {u.phone && (
                                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                                        <Phone size={14} className="text-slate-400" />
                                                        {u.phone}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <Wallet size={16} className="text-slate-400" />
                                                <span className="font-bold text-slate-900">
                                                    {u.walletBalance?.toLocaleString() || "0"} F
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tight ${u.role === 'provider' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                                                }`}>
                                                {u.role === 'provider' ? 'Prestataire' : 'Client'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-2">
                                                {u.isBlocked ? (
                                                    <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-lg border border-red-100 w-fit">
                                                        <ShieldAlert size={12} /> BLOQUÉ
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 w-fit">
                                                        <Shield size={12} /> ACTIF
                                                    </span>
                                                )}

                                                {(u.verificationStatus === 'pending' || u.isVerified === 'pending') && (
                                                    <button
                                                        onClick={() => router.push('/verifications')}
                                                        className="flex items-center gap-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-lg border border-orange-100 w-fit hover:bg-orange-100 transition-colors"
                                                    >
                                                        <ShieldCheck size={12} /> VERIF. ATTENTE
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleOpenDetails(u)}
                                                    className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 bg-slate-50 transition-all shadow-sm"
                                                    title="Détails de l'utilisateur"
                                                >
                                                    <Eye size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleOpenMessageModal(u)}
                                                    className="p-2 rounded-xl text-[#0CB7F2] hover:bg-blue-50 bg-slate-50 transition-all shadow-sm"
                                                    title="Envoyer un message"
                                                >
                                                    <MessageSquare size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleOpenWalletModal(u)}
                                                    className="p-2 rounded-xl text-amber-600 hover:bg-amber-50 bg-slate-50 transition-all shadow-sm"
                                                    title="Ajuster le portefeuille"
                                                >
                                                    <Wallet size={18} />
                                                </button>
                                                <button
                                                    disabled={processingId === u.id}
                                                    onClick={() => handleToggleStatus(u.id, u.isBlocked)}
                                                    className={`p-2 rounded-xl transition-all shadow-sm ${u.isBlocked
                                                        ? 'text-emerald-600 hover:bg-emerald-50 bg-slate-50'
                                                        : 'text-red-600 hover:bg-red-50 bg-slate-50'
                                                        }`}
                                                    title={u.isBlocked ? "Débloquer" : "Bloquer"}
                                                >
                                                    {processingId === u.id ? (
                                                        <Loader2 className="animate-spin" size={20} />
                                                    ) : u.isBlocked ? (
                                                        <Unlock size={20} />
                                                    ) : (
                                                        <Ban size={20} />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {filteredUsers.length === 0 && (
                            <div className="p-12 text-center">
                                <p className="text-slate-500 italic">Aucun utilisateur ne correspond à votre recherche.</p>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Modal de Message */}
            {messageModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900">
                                    {isGlobal ? "Annonce à tous les utilisateurs" : "Nouveau Message"}
                                </h3>
                                <p className="text-sm text-slate-500 mt-1">
                                    À: <span className="font-semibold text-[#0CB7F2] text-base">
                                        {isGlobal ? "Tous les utilisateurs (" + users.length + ")" : selectedUser?.prenom + " " + selectedUser?.nom}
                                    </span>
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
                                    placeholder="Ex: Mise à jour de votre compte"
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
                                        Envoyer le message
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Modal de Détails */}
            {detailsModal && viewUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
                        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-slate-900">Détails de {viewUser.prenom} {viewUser.nom}</h3>
                            <button onClick={() => setDetailsModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                                <X size={24} className="text-slate-400" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Informations Personnelles */}
                            <div className="space-y-6">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Profil</h4>
                                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4">
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                            <span className="text-sm text-slate-500">Prénom & Nom</span>
                                            <span className="font-bold text-slate-900">{viewUser.prenom} {viewUser.nom}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                            <span className="text-sm text-slate-500">Email</span>
                                            <span className="font-bold text-slate-900">{viewUser.email || "Non renseigné"}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                            <span className="text-sm text-slate-500">Téléphone</span>
                                            <span className="font-bold text-slate-900">{viewUser.phone || "Non renseigné"}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                            <span className="text-sm text-slate-500">Localisation</span>
                                            <span className="font-bold text-slate-900">{viewUser.region ? `${viewUser.region}, ${viewUser.ville || ""}` : "Non renseignée"}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                            <span className="text-sm text-slate-500">Rôle</span>
                                            <span className="px-2 py-0.5 rounded-lg bg-blue-100 text-blue-700 text-[10px] font-bold uppercase">
                                                {viewUser.role === 'provider' ? 'Prestataire' : 'Client'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center py-2">
                                            <span className="text-sm text-slate-500">Solde Wallet</span>
                                            <span className="font-bold text-[#0CB7F2] text-lg">{viewUser.walletBalance?.toLocaleString() || "0"} F</span>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Statut</h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className={`p-4 rounded-2xl border ${viewUser.isBlocked ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
                                            <p className="text-[10px] font-bold uppercase text-slate-500 mb-1">Accès Compte</p>
                                            <p className={`font-bold ${viewUser.isBlocked ? 'text-red-600' : 'text-emerald-600'}`}>
                                                {viewUser.isBlocked ? 'Bloqué' : 'Actif'}
                                            </p>
                                        </div>
                                        <div className={`p-4 rounded-2xl border ${viewUser.isVerified === true ? 'bg-emerald-50 border-emerald-100' : (viewUser.verificationStatus === 'pending' || viewUser.isVerified === 'pending') ? 'bg-orange-50 border-orange-100' : 'bg-slate-50 border-slate-100'}`}>
                                            <p className="text-[10px] font-bold uppercase text-slate-500 mb-1">Vérification</p>
                                            <p className={`font-bold ${viewUser.isVerified === true ? 'text-emerald-600' : (viewUser.verificationStatus === 'pending' || viewUser.isVerified === 'pending') ? 'text-orange-600' : 'text-slate-500'}`}>
                                                {viewUser.isVerified === true ? 'Vérifié' : (viewUser.verificationStatus === 'pending' || viewUser.isVerified === 'pending') ? 'En attente' : 'Non vérifié'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Documents de Vérification */}
                            <div>
                                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Documents soumis</h4>
                                <div className="space-y-4">
                                    {/* Recto */}
                                    <div>
                                        <p className="text-xs font-bold text-slate-500 mb-2">1. Pièce d'Identité (Recto)</p>
                                        <div className="aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                            {viewUser.verificationDocuments?.idFront || viewUser.identityDocumentURL ? (
                                                <img
                                                    src={viewUser.verificationDocuments?.idFront || viewUser.identityDocumentURL}
                                                    className="w-full h-full object-contain cursor-zoom-in"
                                                    alt="Recto"
                                                    onClick={() => window.open(viewUser.verificationDocuments?.idFront || viewUser.identityDocumentURL, '_blank')}
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-400 italic text-sm">Non fourni</div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Verso */}
                                    {viewUser.verificationDocuments?.idBack && (
                                        <div>
                                            <p className="text-xs font-bold text-slate-500 mb-2">2. Pièce d'Identité (Verso)</p>
                                            <div className="aspect-[16/10] bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                                <img
                                                    src={viewUser.verificationDocuments.idBack}
                                                    className="w-full h-full object-contain cursor-zoom-in"
                                                    alt="Verso"
                                                    onClick={() => window.open(viewUser.verificationDocuments.idBack, '_blank')}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Selfie */}
                                    {viewUser.verificationDocuments?.selfie && (
                                        <div>
                                            <p className="text-xs font-bold text-slate-500 mb-2">3. Selfie de contrôle</p>
                                            <div className="aspect-square w-32 bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                                                <img
                                                    src={viewUser.verificationDocuments.selfie}
                                                    className="w-full h-full object-cover cursor-zoom-in"
                                                    alt="Selfie"
                                                    onClick={() => window.open(viewUser.verificationDocuments.selfie, '_blank')}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {!viewUser.verificationDocuments && !viewUser.identityDocumentURL && (
                                        <div className="bg-slate-50 p-8 rounded-2xl border border-dashed border-slate-200 text-center">
                                            <ShieldAlert className="mx-auto text-slate-300 mb-2" size={32} />
                                            <p className="text-sm text-slate-400">Aucun document soumis pour le moment.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setDetailsModal(false)}
                                className="px-6 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
                            >
                                Fermer
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
