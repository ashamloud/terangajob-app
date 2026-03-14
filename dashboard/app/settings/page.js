"use client";

import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import { Settings, Save, Loader2, Info, RefreshCw, Shield, Percent, Wallet, Users, AlertTriangle, Trash2, Download, Globe } from "lucide-react";
import { db } from "../../lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp, collection, getDocs, query, where } from "firebase/firestore";
import { runDatabaseCleanup } from "../../lib/system";

export default function SettingsPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [cleaning, setCleaning] = useState(false);
    const [status, setStatus] = useState(null);
    const [stats, setStats] = useState({});

    const [config, setConfig] = useState({
        commissionRate: 5,
        withdrawalFeeRate: 5,
        withdrawalFeeCap: 10000,
        minWithdrawal: 1000,
        maxWithdrawal: 200000,
        minRecharge: 500,
        referralBonus: 250,
        maintenanceMode: false,
        referralEnabled: true,
        supportWhatsApp: "78 305 55 20",
        supportEmail: "TerangaJob@yahoo.com",
        appDownloadUrl: "https://github.com/ashamloud/tj-apk/raw/main/TerangaJob.apk",
        webAppUrl: "https://terangajob-app.netlify.app/",
    });

    useEffect(() => {
        loadConfig();
        loadStats();
    }, []);

    const loadConfig = async () => {
        try {
            const docRef = doc(db, "app_config", "settings");
            const snap = await getDoc(docRef);
            if (snap.exists()) {
                setConfig(prev => ({ ...prev, ...snap.data() }));
            }
        } catch (err) {
            console.error("Erreur chargement config:", err);
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        try {
            const usersSnap = await getDocs(collection(db, "users"));
            const tasksSnap = await getDocs(collection(db, "tasks"));
            const withdrawalsSnap = await getDocs(query(collection(db, "withdrawals"), where("status", "==", "pending")));
            const verificationsSnap = await getDocs(query(collection(db, "users"), where("verificationStatus", "==", "pending")));

            setStats({
                totalUsers: usersSnap.size,
                totalTasks: tasksSnap.size,
                pendingWithdrawals: withdrawalsSnap.size,
                pendingVerifications: verificationsSnap.size,
            });
        } catch (err) {
            console.error("Stats error:", err);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        setStatus(null);
        try {
            await setDoc(doc(db, "app_config", "settings"), {
                ...config,
                updatedAt: serverTimestamp(),
            }, { merge: true });
            setStatus({ type: "success", text: "Configuration sauvegardée !" });
        } catch (err) {
            setStatus({ type: "error", text: "Erreur: " + err.message });
        } finally {
            setSaving(false);
        }
    };

    const handleCleanup = async () => {
        if (!confirm("Voulez-vous vraiment supprimer les discussions et tâches closes de plus de 15 jours ? Cette action est irréversible.")) return;

        setCleaning(true);
        setStatus(null);
        try {
            const result = await runDatabaseCleanup();
            if (result.success) {
                setStatus({ type: "success", text: `Nettoyage terminé ! ${result.count} éléments supprimés.` });
                loadStats();
            } else {
                setStatus({ type: "error", text: "Erreur nettoyage: " + result.error });
            }
        } catch (err) {
            setStatus({ type: "error", text: "Erreur système: " + err.message });
        } finally {
            setCleaning(false);
        }
    };

    const ConfigField = ({ label, field, type = "number", suffix, icon: Icon, description }) => (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
            <div className="flex items-start gap-3">
                {Icon && <Icon size={20} className="text-[#0CB7F2] mt-0.5" />}
                <div className="flex-1">
                    <label className="block text-sm font-bold text-slate-700 mb-1">{label}</label>
                    {description && <p className="text-xs text-slate-400 mb-3">{description}</p>}
                    <div className="flex items-center gap-2">
                        <input
                            type={type}
                            value={config[field]}
                            onChange={(e) => setConfig(prev => ({
                                ...prev,
                                [field]: type === "number" ? Number(e.target.value) : e.target.value
                            }))}
                            className="flex-1 p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0CB7F2] bg-slate-50"
                        />
                        {suffix && <span className="text-sm font-bold text-slate-500 whitespace-nowrap">{suffix}</span>}
                    </div>
                </div>
            </div>
        </div>
    );

    const ConfigToggle = ({ label, field, description, icon: Icon }) => (
        <div className="bg-white rounded-xl border border-slate-100 p-5">
            <div className="flex items-center gap-3">
                {Icon && <Icon size={20} className="text-[#0CB7F2]" />}
                <div className="flex-1">
                    <label className="block text-sm font-bold text-slate-700">{label}</label>
                    {description && <p className="text-xs text-slate-400 mt-1">{description}</p>}
                </div>
                <button
                    onClick={() => setConfig(prev => ({ ...prev, [field]: !prev[field] }))}
                    className={`w-14 h-7 rounded-full relative transition-colors ${config[field] ? "bg-blue-600" : "bg-slate-300"}`}
                >
                    <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all shadow ${config[field] ? "right-1" : "left-1"}`} />
                </button>
            </div>
        </div>
    );

    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <Sidebar />
                <main className="ml-60 p-8 flex justify-center items-center h-screen">
                    <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />
            <main className="ml-60 p-8">
                <header className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                            <Settings className="text-[#0CB7F2]" /> Configuration
                        </h2>
                        <p className="text-slate-500 mt-1">Paramètres de l'application TerangaJob</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={handleCleanup}
                            disabled={cleaning}
                            className="bg-white text-red-600 border border-red-100 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-red-50 transition-all disabled:opacity-50"
                        >
                            {cleaning ? <Loader2 className="animate-spin" size={20} /> : <Trash2 size={20} />}
                            Nettoyer la base (15j)
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-[#0CB7F2] text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-[#0AA8E0] transition-all disabled:opacity-50 shadow-lg shadow-[#0CB7F2]/20"
                        >
                            {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                            Sauvegarder
                        </button>
                    </div>
                </header>

                {status && (
                    <div className={`p-4 mb-6 rounded-xl text-sm font-medium ${status.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                        {status.text}
                    </div>
                )}

                {/* Stats rapides */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                        <Users size={20} className="mx-auto text-[#0CB7F2] mb-2" />
                        <p className="text-2xl font-bold text-slate-800">{stats.totalUsers || 0}</p>
                        <p className="text-xs text-slate-400">Utilisateurs</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                        <Info size={20} className="mx-auto text-emerald-500 mb-2" />
                        <p className="text-2xl font-bold text-slate-800">{stats.totalTasks || 0}</p>
                        <p className="text-xs text-slate-400">Tâches</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                        <Wallet size={20} className="mx-auto text-amber-500 mb-2" />
                        <p className="text-2xl font-bold text-slate-800">{stats.pendingWithdrawals || 0}</p>
                        <p className="text-xs text-slate-400">Retraits en attente</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                        <Shield size={20} className="mx-auto text-violet-500 mb-2" />
                        <p className="text-2xl font-bold text-slate-800">{stats.pendingVerifications || 0}</p>
                        <p className="text-xs text-slate-400">Vérif. en attente</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Commissions */}
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Percent size={18} className="text-[#0CB7F2]" /> Commissions & Frais
                        </h3>
                        <div className="space-y-4">
                            <ConfigField label="Commission TerangaJob" field="commissionRate" suffix="%" icon={Percent} description="Prélevée sur chaque paiement de service terminé" />
                            <ConfigField label="Frais de retrait" field="withdrawalFeeRate" suffix="%" icon={Percent} description="Pourcentage prélevé sur les retraits" />
                            <ConfigField label="Plafond frais de retrait" field="withdrawalFeeCap" suffix="FCFA" icon={Wallet} description="Montant maximum des frais de retrait" />
                        </div>
                    </div>

                    {/* Limites */}
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Wallet size={18} className="text-emerald-500" /> Limites Financières
                        </h3>
                        <div className="space-y-4">
                            <ConfigField label="Retrait minimum" field="minWithdrawal" suffix="FCFA" icon={Wallet} />
                            <ConfigField label="Retrait maximum" field="maxWithdrawal" suffix="FCFA" icon={Wallet} />
                            <ConfigField label="Recharge minimum" field="minRecharge" suffix="FCFA" icon={Wallet} />
                            <ConfigField label="Bonus de parrainage" field="referralBonus" suffix="FCFA" icon={Users} description="Montant crédité au parrain pour chaque filleul" />
                        </div>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Info size={18} className="text-violet-500" /> Support & Contact
                        </h3>
                        <div className="space-y-4">
                            <ConfigField label="WhatsApp Support" field="supportWhatsApp" type="text" icon={Info} />
                            <ConfigField label="Email Support" field="supportEmail" type="text" icon={Info} />
                        </div>
                    </div>

                    {/* Fonctionnalités */}
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Shield size={18} className="text-amber-500" /> Fonctionnalités
                        </h3>
                        <div className="space-y-4">
                            <ConfigToggle
                                label="Système de parrainage"
                                field="referralEnabled"
                                description="Activer/désactiver la génération de codes de parrainage"
                                icon={Users}
                            />
                            <ConfigToggle
                                label="Mode maintenance"
                                field="maintenanceMode"
                                description="Bloquer temporairement l'accès à l'application"
                                icon={AlertTriangle}
                            />
                        </div>
                    </div>

                    {/* Application Mobile */}
                    <div className="lg:col-span-2">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Download size={18} className="text-pink-500" /> Application &amp; Site Vitrine
                        </h3>
                        <div className="space-y-4">
                            <ConfigField
                                label="Lien de téléchargement (APK Android)"
                                field="appDownloadUrl"
                                type="text"
                                icon={Download}
                                description="Ce lien sera automatiquement mis à jour sur tous les boutons 'Télécharger l'APK' du site vitrine."
                            />
                            <ConfigField
                                label="Lien de l'application Web"
                                field="webAppUrl"
                                type="text"
                                icon={Globe}
                                description="Ce lien sera utilisé sur tous les boutons 'Utiliser sur le Web' du site vitrine. Idéal pour pointer vers la version web de l'appli (iPhone, PC)."
                            />
                        </div>
                    </div>
                </div>

                <div className="mt-8 bg-amber-50 rounded-2xl border border-amber-100 p-6">
                    <h3 className="text-lg font-bold text-amber-800 mb-2 flex items-center gap-2">
                        <AlertTriangle size={20} /> Maintenance de la Base de Données
                    </h3>
                    <p className="text-amber-700 text-sm mb-4">
                        Conformément aux règles de gestion de l'application, vous pouvez nettoyer manuellement les anciennes données pour optimiser les performances et respecter les limites de stockage Firestore.
                    </p>
                    <ul className="text-amber-600 text-xs space-y-1 mb-4">
                        <li>• Supprime les conversations n'ayant aucun message depuis plus de 15 jours.</li>
                        <li>• Supprime les tâches terminées ou annulées il y a plus de 15 jours.</li>
                        <li>• Cette action est irréversible.</li>
                    </ul>
                    <button
                        onClick={handleCleanup}
                        disabled={cleaning}
                        className="bg-amber-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-amber-700 transition-all disabled:opacity-50 shadow-md"
                    >
                        {cleaning ? <Loader2 className="animate-spin" size={20} /> : <RefreshCw size={20} />}
                        Lancer le nettoyage complet
                    </button>
                </div>
            </main>
        </div>
    );
}
