import React, { useState, useEffect, useRef } from 'react';
import {
  X, FolderOpen, Save, Download, Upload, Trash2,
  Plus, Calendar, Sparkles, Check, AlertCircle, FileText
} from 'lucide-react';
import {
  listAllProjects,
  saveCurrentProject,
  loadProjectToCanvas,
  deleteProjectFromDb,
  exportLogoProFile,
  importLogoProFile,
  type LogoProject
} from '../../core/storage/projectDb';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({ isOpen, onClose }) => {
  const [projects, setProjects] = useState<LogoProject[]>([]);
  const [search, setSearch] = useState('');
  const [saveName, setSaveName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshProjects = async () => {
    try {
      const list = await listAllProjects();
      setProjects(list);
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshProjects();
      setMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3500);
  };

  const handleSaveCurrent = async () => {
    setIsSaving(true);
    try {
      const saved = await saveCurrentProject(saveName);
      showFeedback(`Proyecto "${saved.name}" guardado exitosamente.`);
      setSaveName('');
      await refreshProjects();
    } catch (err) {
      showFeedback('Error al guardar el proyecto actual.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenProject = async (project: LogoProject) => {
    const ok = await loadProjectToCanvas(project);
    if (ok) {
      showFeedback(`Proyecto "${project.name}" cargado en el lienzo.`);
      setTimeout(() => onClose(), 600);
    } else {
      showFeedback('No se pudo cargar el proyecto.', 'error');
    }
  };

  const handleDeleteProject = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('¿Seguro que deseas eliminar este proyecto de la base de datos local?')) {
      await deleteProjectFromDb(id);
      showFeedback('Proyecto eliminado.');
      await refreshProjects();
    }
  };

  const handleExportProject = async (project: LogoProject, e: React.MouseEvent) => {
    e.stopPropagation();
    await exportLogoProFile(project);
    showFeedback('Archivo .logopro descargado.');
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importLogoProFile(file);
      showFeedback(`Proyecto "${imported.name}" importado y cargado con éxito.`);
      await refreshProjects();
      setTimeout(() => onClose(), 800);
    } catch (err: any) {
      showFeedback(err?.message || 'Error al importar el archivo .logopro', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleNewBlank = () => {
    if (window.confirm('¿Deseas iniciar un nuevo proyecto en blanco?')) {
      if (svgBridge.canvas) {
        svgBridge.canvas.clear();
        svgBridge.updateLayers();
        svgBridge.notify('changed');
        svgBridge.notify('layers-tree-changed');
      }
      onClose();
    }
  };

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center md:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full md:max-w-4xl h-full md:h-auto md:max-h-[85vh] flex flex-col rounded-none md:rounded-2xl bg-studio-panel border-0 md:border md:border-cyan-500/20 shadow-2xl shadow-cyan-950/40 text-studio-text overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 md:py-4 border-b border-studio-line bg-studio-header shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <FolderOpen size={18} className="text-studio-text" />
            </div>
            <div>
              <h2 className="text-base font-bold text-studio-text tracking-wide">
                Gestión de Proyectos Logo Studio PRO
              </h2>
              <p className="text-xs text-studio-muted">
                Almacenamiento local ultrarrápido y formato nativo .logopro
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-studio-muted hover:text-studio-text hover:bg-studio-card-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Action Bar (Save current, Import, Search, New) */}
        <div className="p-4 bg-studio-header border-b border-studio-line-subtle flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2 flex-1 min-w-[280px]">
            <input
              type="text"
              placeholder="Nombre para guardar proyecto actual..."
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              className="flex-1 bg-studio-card border border-studio-line rounded-xl px-3 py-2 text-xs text-studio-text placeholder-gray-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              onClick={handleSaveCurrent}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 shadow-md shadow-cyan-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>Guardar</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              accept=".logopro,application/json"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-medium text-studio-text hover:text-studio-text flex items-center gap-1.5 transition-all cursor-pointer"
              title="Cargar un archivo .logopro desde tu equipo"
            >
              <Upload size={14} className="text-cyan-400" />
              <span>Importar .logopro</span>
            </button>

            <button
              onClick={handleNewBlank}
              className="px-3 py-2 rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-medium text-studio-text hover:text-studio-text flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus size={14} className="text-green-400" />
              <span>Lienzo Nuevo</span>
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {message && (
          <div className={`px-6 py-2.5 text-xs flex items-center gap-2 border-b ${
            message.type === 'success'
              ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20'
              : 'bg-red-500/10 text-red-300 border-red-500/20'
          }`}>
            {message.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Search Bar */}
        <div className="px-6 py-3 bg-studio-header border-b border-studio-line-subtle flex items-center justify-between">
          <input
            type="text"
            placeholder="Buscar proyectos guardados..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-sm bg-studio-card border border-studio-line rounded-xl px-3 py-1.5 text-xs text-studio-text placeholder-gray-500 focus:outline-none focus:border-cyan-400"
          />
          <span className="text-xs text-studio-faint">
            {filteredProjects.length} proyecto{filteredProjects.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Projects Grid */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 min-h-[300px]">
          {filteredProjects.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center text-center py-12 text-studio-faint">
              <FileText size={40} className="stroke-[1.5] text-studio-faint mb-3" />
              <p className="text-sm font-medium text-studio-muted">No hay proyectos encontrados</p>
              <p className="text-xs text-studio-faint mt-1">Guarda tu diseño actual o importa un archivo .logopro</p>
            </div>
          ) : (
            filteredProjects.map((p) => (
              <div
                key={p.id}
                onClick={() => handleOpenProject(p)}
                className="group relative flex flex-col rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line hover:border-cyan-500/50 p-3 transition-all cursor-pointer shadow-lg hover:shadow-cyan-950/30"
              >
                {/* Thumbnail Preview */}
                <div className="w-full h-36 rounded-lg bg-studio-app border border-studio-line-subtle flex items-center justify-center overflow-hidden relative mb-3">
                  {p.thumbnail ? (
                    <img
                      src={p.thumbnail}
                      alt={p.name}
                      className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <Sparkles size={24} className="text-cyan-500/30" />
                  )}
                  <div className="absolute inset-0 bg-cyan-900/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="px-3 py-1 rounded-full bg-cyan-500 text-white text-[11px] font-bold shadow-lg">
                      Abrir en Lienzo
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-xs font-bold text-studio-text truncate group-hover:text-cyan-300 transition-colors">
                    {p.name}
                  </h3>
                </div>

                <div className="flex items-center justify-between text-[10px] text-studio-faint border-t border-studio-line-subtle pt-2 mt-auto">
                  <span className="flex items-center gap-1">
                    <Calendar size={11} />
                    {new Date(p.updatedAt).toLocaleDateString()}
                  </span>
                  
                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handleExportProject(p, e)}
                      title="Descargar archivo .logopro"
                      className="p-1 rounded-lg text-studio-muted hover:text-cyan-300 hover:bg-studio-card-hover transition-colors"
                    >
                      <Download size={13} />
                    </button>
                    <button
                      onClick={(e) => handleDeleteProject(p.id, e)}
                      title="Eliminar de proyectos"
                      className="p-1 rounded-lg text-studio-muted hover:text-red-400 hover:bg-studio-card-hover transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-studio-header border-t border-studio-line flex items-center justify-between text-xs text-studio-faint">
          <span>Formato .logopro 100% compatible con vectorización Bézier</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors"
          >
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};
