"use client";

import { useEffect, useState } from "react";
import { getAllTasks, deleteTask, adminUpdateTaskStatus, getTaskApplications, getTaskEscrows } from "../../lib/tasks";
import Sidebar from "../../components/Sidebar";
import {
    ClipboardList,
    Search,
    Trash2,
    MapPin,
    Clock,
    Tag,
    AlertCircle,
    CheckCircle,
    Loader2,
    Filter,
    Users,
    CreditCard,
    ChevronDown,
    X,
    Eye,
} from "lucide-react";

export default function TasksPage() {
    const [tasks, setTasks] = useState([]);
    const [filteredTasks, setFilteredTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [processingId, setProcessingId] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskApplications, setTaskApplications] = useState([]);
    const [taskEscrows, setTaskEscrows] = useState([]);
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
        fetchTasks();
    }, []);

    useEffect(() => {
        const results = tasks.filter(t => {
            const matchesSearch = t.title?.toLowerCase().includes(search.toLowerCase()) ||
                t.description?.toLowerCase().includes(search.toLowerCase());
            const matchesStatus = statusFilter === "all" || t.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
        setFilteredTasks(results);
    }, [search, statusFilter, tasks]);

    const fetchTasks = async () => {
        setLoading(true);
        try {
            const data = await getAllTasks();
            setTasks(data);
            setFilteredTasks(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (taskId) => {
        if (!confirm("Voulez-vous vraiment supprimer définitivement cette tâche ? Cette action est irréversible.")) return;

        setProcessingId(taskId);
        const result = await deleteTask(taskId);
        if (result.success) {
            setTasks(prev => prev.filter(t => t.id !== taskId));
            if (selectedTask?.id === taskId) setSelectedTask(null);
        } else {
            alert("Erreur: " + result.error);
        }
        setProcessingId(null);
    };

    const handleStatusChange = async (taskId, newStatus) => {
        if (!confirm(`Changer le statut en "${newStatus}" ? (Admin override)`)) return;
        setProcessingId(taskId);
        const result = await adminUpdateTaskStatus(taskId, newStatus);
        if (result.success) {
            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
            if (selectedTask?.id === taskId) {
                setSelectedTask(prev => ({ ...prev, status: newStatus }));
            }
        } else {
            alert("Erreur: " + result.error);
        }
        setProcessingId(null);
    };

    const openDetail = async (task) => {
        setSelectedTask(task);
        setDetailLoading(true);
        try {
            const [apps, escrows] = await Promise.all([
                getTaskApplications(task.id),
                getTaskEscrows(task.id),
            ]);
            setTaskApplications(apps);
            setTaskEscrows(escrows);
        } catch (e) {
            console.error(e);
        }
        setDetailLoading(false);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'open': return 'bg-emerald-100 text-emerald-700';
            case 'assigned': return 'bg-amber-100 text-amber-700';
            case 'in_progress': return 'bg-blue-100 text-blue-700';
            case 'done': return 'bg-violet-100 text-violet-700';
            case 'completed': return 'bg-slate-100 text-slate-700';
            case 'cancelled': return 'bg-red-100 text-red-700';
            default: return 'bg-slate-100 text-slate-700';
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case 'open': return 'Disponible';
            case 'assigned': return 'Assignée';
            case 'in_progress': return 'En cours';
            case 'done': return 'Fait';
            case 'completed': return 'Terminée';
            case 'cancelled': return 'Annulée';
            default: return status;
        }
    };

    const statuses = ['open', 'assigned', 'in_progress', 'done', 'completed', 'cancelled'];

    return (
        <div className="min-h-screen bg-white">
            <Sidebar />

            <main className="ml-60 p-8">
                <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                            <ClipboardList className="text-[#0CB7F2]" size={32} />
                            Modération des Tâches
                        </h2>
                        <p className="text-slate-500 mt-2">
                            Supervisez les annonces publiées sur la plateforme ({tasks.length} total)
                        </p>
                    </div>

                    <div className="flex gap-4">
                        <div className="relative w-64">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Rechercher..."
                                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                            />
                        </div>

                        <div className="relative">
                            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="pl-12 pr-10 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all appearance-none"
                            >
                                <option value="all">Tous les statuts</option>
                                <option value="open">Disponible</option>
                                <option value="assigned">Assignée</option>
                                <option value="in_progress">En cours</option>
                                <option value="done">Fait</option>
                                <option value="completed">Terminée</option>
                                <option value="cancelled">Annulée</option>
                            </select>
                        </div>
                    </div>
                </header>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="animate-spin text-[#0CB7F2]" size={40} />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredTasks.map((task) => (
                            <div key={task.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col hover:shadow-md transition-all group">
                                <div className="flex justify-between items-start mb-4">
                                    <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-tight ${getStatusColor(task.status)}`}>
                                        {getStatusLabel(task.status)}
                                    </span>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => openDetail(task)}
                                            className="text-slate-300 hover:text-[#0CB7F2] transition-colors p-1"
                                            title="Voir détails"
                                        >
                                            <Eye size={18} />
                                        </button>
                                        <button
                                            disabled={processingId === task.id}
                                            onClick={() => handleDelete(task.id)}
                                            className="text-slate-300 hover:text-red-500 transition-colors p-1"
                                        >
                                            {processingId === task.id ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
                                        </button>
                                    </div>
                                </div>

                                <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-1">{task.title}</h3>
                                <p className="text-slate-500 text-sm line-clamp-3 mb-4 flex-1">{task.description}</p>

                                {/* Multi-user badge */}
                                {task.isMultiUser && (
                                    <div className="flex items-center gap-1.5 mb-3 px-2 py-1 bg-violet-50 rounded-lg w-fit">
                                        <Users size={12} className="text-violet-600" />
                                        <span className="text-xs font-semibold text-violet-600">
                                            Collectif ({task.assignedProviders?.length || 0}/{task.maxProviders || '∞'})
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center gap-3 mb-4 p-2 bg-slate-50 rounded-xl">
                                    <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 border border-white shadow-sm">
                                        {task.clientPhotoURL ? (
                                            <img src={task.clientPhotoURL} alt={task.clientName} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-sm">
                                                {task.clientName?.[0] || '?'}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs text-slate-400 font-medium">Posté par</span>
                                        <span className="text-sm font-bold text-slate-700 truncate max-w-[150px]">
                                            {task.clientName || 'Utilisateur'}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-2 pt-3 border-t border-slate-50">
                                    <div className="flex items-center gap-2 text-xs text-slate-600">
                                        <MapPin size={14} className="text-slate-400" />
                                        {task.region || task.location || 'Non spécifié'}
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-slate-600">
                                        <Clock size={14} className="text-slate-400" />
                                        {task.createdAt ? new Date(task.createdAt.seconds * 1000).toLocaleDateString() : 'Date inconnue'}
                                    </div>
                                    <div className="flex items-center justify-between mt-2 pt-2">
                                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                            <span className="text-sm text-slate-400 font-normal">Budget:</span>
                                            {task.budgetType === 'negotiable' ? (
                                                <span className="text-amber-600">Négociable</span>
                                            ) : (
                                                <>{Number(task.budget || 0).toLocaleString()} FCFA</>
                                            )}
                                        </div>
                                        <span className="text-[10px] text-slate-400">ID: {task.id.substring(0, 6)}</span>
                                    </div>

                                    {/* Admin status change */}
                                    <div className="pt-2">
                                        <select
                                            value={task.status}
                                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                            disabled={processingId === task.id}
                                            className="w-full text-xs py-1.5 px-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 focus:ring-1 focus:ring-blue-200"
                                        >
                                            {statuses.map(s => (
                                                <option key={s} value={s}>{getStatusLabel(s)}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {filteredTasks.length === 0 && (
                            <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                                <ClipboardList className="mx-auto text-slate-200 mb-4" size={48} />
                                <p className="text-slate-500">Aucune tâche ne correspond à vos critères.</p>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Task Detail Panel */}
            {selectedTask && (
                <div className="fixed inset-0 bg-black/30 z-50 flex justify-end" onClick={() => setSelectedTask(null)}>
                    <div
                        className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex justify-between items-center z-10">
                            <h3 className="text-lg font-bold text-slate-900">Détail de la tâche</h3>
                            <button onClick={() => setSelectedTask(null)} className="p-2 hover:bg-slate-100 rounded-lg">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            <div>
                                <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${getStatusColor(selectedTask.status)}`}>
                                    {getStatusLabel(selectedTask.status)}
                                </span>
                                {selectedTask.isMultiUser && (
                                    <span className="ml-2 px-2 py-1 bg-violet-50 text-violet-600 text-xs font-semibold rounded-lg">
                                        👥 Collectif ({selectedTask.assignedProviders?.length || 0}/{selectedTask.maxProviders})
                                    </span>
                                )}
                                {selectedTask.isUrgent && (
                                    <span className="ml-2 px-2 py-1 bg-red-50 text-red-600 text-xs font-semibold rounded-lg">
                                        ⚡ Urgent
                                    </span>
                                )}
                            </div>

                            <h4 className="text-xl font-bold text-slate-900">{selectedTask.title}</h4>
                            <p className="text-slate-600 text-sm leading-relaxed">{selectedTask.description || 'Aucune description.'}</p>

                            <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Budget</span>
                                    <span className="font-bold">
                                        {selectedTask.budgetType === 'negotiable' ? 'Négociable' : `${Number(selectedTask.budget || 0).toLocaleString()} FCFA`}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Localisation</span>
                                    <span className="font-medium">{selectedTask.region || 'Non spécifié'}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Candidatures</span>
                                    <span className="font-medium">{selectedTask.applicantsCount || 0}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Vues</span>
                                    <span className="font-medium">{selectedTask.viewsCount || 0}</span>
                                </div>
                            </div>

                            {/* Applications */}
                            <div>
                                <h5 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                                    <Users size={16} />
                                    Candidatures ({taskApplications.length})
                                </h5>
                                {detailLoading ? (
                                    <div className="flex justify-center py-4">
                                        <Loader2 className="animate-spin text-[#0CB7F2]" size={24} />
                                    </div>
                                ) : taskApplications.length === 0 ? (
                                    <p className="text-slate-400 text-sm">Aucune candidature.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {taskApplications.map((app) => (
                                            <div key={app.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                                                <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden flex-shrink-0">
                                                    {app.applicantPhotoURL ? (
                                                        <img src={app.applicantPhotoURL} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-400">
                                                            {app.applicantName?.[0] || '?'}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-semibold text-slate-700">{app.applicantName || 'Utilisateur'}</p>
                                                    <p className="text-xs text-slate-400">
                                                        Statut: <span className={`font-semibold ${app.status === 'accepted' ? 'text-emerald-600' : app.status === 'rejected' ? 'text-red-500' : 'text-amber-500'}`}>{app.status}</span>
                                                        {app.providerStatus === 'done' && <span className="ml-1 text-violet-600">• Fait ✅</span>}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Escrows */}
                            <div>
                                <h5 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                                    <CreditCard size={16} />
                                    Escrows ({taskEscrows.length})
                                </h5>
                                {taskEscrows.length === 0 ? (
                                    <p className="text-slate-400 text-sm">Aucun escrow pour cette tâche.</p>
                                ) : (
                                    <div className="space-y-2">
                                        {taskEscrows.map((esc) => (
                                            <div key={esc.id} className="p-3 bg-slate-50 rounded-xl">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-slate-500">Montant</span>
                                                    <span className="font-bold">{Number(esc.amount || 0).toLocaleString()} FCFA</span>
                                                </div>
                                                <div className="flex justify-between text-xs mt-1">
                                                    <span className="text-slate-400">Statut</span>
                                                    <span className={`font-semibold ${esc.status === 'held' ? 'text-amber-600' : esc.status === 'released' ? 'text-emerald-600' : 'text-red-500'}`}>
                                                        {esc.status === 'held' ? 'Gelé' : esc.status === 'released' ? 'Libéré' : 'Remboursé'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
