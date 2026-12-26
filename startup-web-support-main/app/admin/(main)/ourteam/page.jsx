"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  PlusCircle,
  Pencil,
  Trash2,
  GripVertical,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { ADD_BUTTON_CLASS } from "@/constants";
import ReusableModal from "../../components/ReusableModal";
import teamService from "@/services/team.service";
import TeamForm from "../../components/TeamForm";
import ConfirmModal from "../../components/ConfirmModal";

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const loadTeams = async () => {
    setLoading(true);
    try {
      const res = await teamService.getAll();
      setTeams(res);
    } catch (err) {
      toast.error("Failed to fetch teams");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  const persistOrder = async (nextTeams, previousTeams) => {
    setTeams(nextTeams);
    setReordering(true);
    try {
      const res = await teamService.reorder(nextTeams.map((t) => t.id));
      if (Array.isArray(res?.data)) {
        setTeams(res.data);
      }
      toast.success("Team order updated");
    } catch (err) {
      setTeams(previousTeams);
      toast.error(err.response?.data?.message || "Failed to update team order");
    } finally {
      setReordering(false);
    }
  };

  const handleMove = (index, direction) => {
    if (reordering) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= teams.length) return;

    const previousTeams = [...teams];
    const nextTeams = [...teams];
    const [moved] = nextTeams.splice(index, 1);
    nextTeams.splice(targetIndex, 0, moved);
    persistOrder(nextTeams, previousTeams);
  };

  const handleDragStart = (e, id) => {
    if (reordering) {
      e.preventDefault();
      return;
    }
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(id));
  };

  const handleDragOver = (e, id) => {
    e.preventDefault();
    if (draggedId === null || draggedId === id) return;
    e.dataTransfer.dropEffect = "move";
    if (dragOverId !== id) {
      setDragOverId(id);
    }
  };

  const handleDragLeave = () => {
    setDragOverId(null);
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    setDragOverId(null);
    if (reordering || draggedId === null || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    const fromIndex = teams.findIndex((t) => t.id === draggedId);
    const toIndex = teams.findIndex((t) => t.id === targetId);
    setDraggedId(null);

    if (fromIndex === -1 || toIndex === -1) return;

    const previousTeams = [...teams];
    const nextTeams = [...teams];
    const [moved] = nextTeams.splice(fromIndex, 1);
    nextTeams.splice(toIndex, 0, moved);
    persistOrder(nextTeams, previousTeams);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDeleteClick = (id) => {
    setDeleteId(id);
  };

  const handleConfirmDelete = async () => {
    if (deleteId) {
      try {
        await teamService.remove(deleteId);
        toast.success("Member deleted");
        setDeleteId(null);
        loadTeams();
      } catch (err) {
        toast.error("Failed to delete");
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-4 transition-colors duration-300">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Team Members</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Drag and drop cards or use the arrows to set the display order on the About Us page.
          </p>
        </div>
        <Button
          className={ADD_BUTTON_CLASS}
          onClick={() => {
            setSelected(null);
            setModalOpen(true);
          }}
        >
          <PlusCircle className="w-4 h-4 mr-2" /> Add Member
        </Button>
      </div>

      {loading && teams.length === 0 ? (
        <p className="text-sm text-muted-foreground">Loading team members...</p>
      ) : teams.length === 0 ? (
        <p className="text-sm text-muted-foreground">No team members found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((t, index) => {
            const isDragging = draggedId === t.id;
            const isDragOver = dragOverId === t.id;
            return (
              <Card
                key={t.id}
                draggable={!reordering}
                onDragStart={(e) => handleDragStart(e, t.id)}
                onDragOver={(e) => handleDragOver(e, t.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, t.id)}
                onDragEnd={handleDragEnd}
                className={`shadow-sm transition-all duration-150 ${
                  !reordering ? "cursor-grab active:cursor-grabbing" : "opacity-80"
                } ${isDragging ? "opacity-50 scale-[0.98]" : ""} ${
                  isDragOver ? "ring-2 ring-[#0298DE] border-[#0298DE]" : ""
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <GripVertical className="w-4 h-4 text-gray-400" />
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#0298DE]/10 text-[#0298DE]">
                        #{index + 1}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={index === 0 || reordering}
                        title="Move earlier"
                        aria-label={`Move ${t.name} earlier`}
                        onClick={() => handleMove(index, -1)}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        disabled={index === teams.length - 1 || reordering}
                        title="Move later"
                        aria-label={`Move ${t.name} later`}
                        onClick={() => handleMove(index, 1)}
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {t.image && (
                    <img
                      src={t.image}
                      alt={t.name}
                      draggable={false}
                      className="w-full h-40 object-cover rounded-xl mb-3"
                    />
                  )}
                  <h2 className="text-lg font-semibold">{t.name}</h2>
                  <p className="text-sm text-gray-500">{t.position}</p>
                  {t.description && (
                    <p className="text-sm mt-2 text-gray-600">{t.description}</p>
                  )}

                  <div className="flex justify-end gap-2 mt-3">
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => {
                        setSelected(t);
                        setModalOpen(true);
                      }}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={() => handleDeleteClick(t.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Reusable Modal */}
      <ReusableModal
        title={selected ? "Edit Member" : "Add Member"}
        open={modalOpen}
        onOpenChange={setModalOpen}
      >
        <TeamForm
          selected={selected}
          onClose={() => setModalOpen(false)}
          onSuccess={loadTeams}
        />
      </ReusableModal>

      <ConfirmModal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Team Member"
        description="Are you sure you want to delete this team member? This action cannot be undone."
      />
    </div>
  );
}
