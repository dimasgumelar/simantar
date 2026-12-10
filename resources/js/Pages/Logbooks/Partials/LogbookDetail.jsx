import React, { useRef, useState } from "react";
import { router, useForm } from "@inertiajs/react";
import {
    FaPlus,
    FaEdit,
    FaTrash,
    FaCopy,
    FaArrowUp,
    FaArrowDown,
    FaChevronLeft,
    FaChevronRight,
} from "react-icons/fa";
import DeleteModal from "@/Components/DeleteModal";
import Roles from "@/utils/UserFromUsePage";
import EventFormModal from "./EventFormModal";
import CopyEventsModal from "./CopyEventsModal";
import NoteFormModal from "./NoteFormModal";
import DetailModal from "./DetailModal";
import NotesGroupModal from "./NotesGroupModal";
import { noteCategoryLabel } from "@/Pages/Logbooks/Constant";

const PX_PER_MINUTE = 2;
const MIN_CARD_HEIGHT = 56;
const END_OF_DAY_MINUTES = 23 * 60 + 59;

function toMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

function formatMinutes(total) {
    const hours = Math.floor(total / 60)
        .toString()
        .padStart(2, "0");
    const minutes = (total % 60).toString().padStart(2, "0");
    return `${hours}:${minutes}`;
}

function getResizeConfig(event, edge, adjacentEvent = null) {
    const start = toMinutes(event.start_time);
    const end = toMinutes(event.end_time);

    if (edge === "start") {
        return {
            initialBoundary: start,
            minBoundary: adjacentEvent
                ? toMinutes(adjacentEvent.end_time)
                : 0,
            maxBoundary: end - 1,
            updates: [{ event, field: "start_time" }],
        };
    }

    if (edge === "end") {
        return {
            initialBoundary: end,
            minBoundary: start + 1,
            maxBoundary: adjacentEvent
                ? toMinutes(adjacentEvent.start_time)
                : 1439,
            updates: [{ event, field: "end_time" }],
        };
    }

    if (edge === "shared-start" && adjacentEvent) {
        return {
            initialBoundary: start,
            minBoundary: toMinutes(adjacentEvent.start_time) + 1,
            maxBoundary: end - 1,
            updates: [
                { event: adjacentEvent, field: "end_time" },
                { event, field: "start_time" },
            ],
        };
    }

    return null;
}

// Merges notes with intersecting time ranges into clusters so a busy
// timeslot renders as a single "stack" card instead of many cramped ones.
function clusterOverlapping(items) {
    const sorted = [...items].sort(
        (a, b) => a.start - b.start || a.end - b.end
    );
    const clusters = [];
    let current = null;
    for (const item of sorted) {
        if (current && item.start < current.end) {
            current.items.push(item);
            current.end = Math.max(current.end, item.end);
        } else {
            current = { start: item.start, end: item.end, items: [item] };
            clusters.push(current);
        }
    }
    return clusters;
}

export default function LogbookDetail({
    logbook,
    latestCopyableDate = null,
    eventNameSuggestions = [],
    eventTemplates = [],
}) {
    const { role } = Roles();

    const canManage = role.hasOperator || role.hasKoordinator;
    const [resizePreview, setResizePreview] = useState(null);
    const eventResizeRef = useRef(null);
    const eventsForDisplay = logbook.events.map((event) => {
        const preview = resizePreview?.find((item) => item.id === event.id);
        return preview ? { ...event, ...preview } : event;
    });
    const eventAddSlots = eventsForDisplay.flatMap((event, index) => {
        const start = toMinutes(event.end_time);
        const end = eventsForDisplay[index + 1]
            ? toMinutes(eventsForDisplay[index + 1].start_time)
            : END_OF_DAY_MINUTES;

        if (end <= start) return [];

        return [
            {
                start,
                end,
                isLast: index === eventsForDisplay.length - 1,
                eventStart: toMinutes(event.start_time),
            },
        ];
    });

    const allTimes = [
        ...logbook.events.flatMap((event) => [
            event.start_time,
            event.end_time,
        ]),
        ...logbook.notes.flatMap((note) => [note.start_time, note.end_time]),
    ].map(toMinutes);

    let axisStart = 0;
    let axisEnd = 60;
    if (allTimes.length > 0) {
        axisStart = Math.floor(Math.min(...allTimes) / 60) * 60;
        axisEnd = Math.ceil(Math.max(...allTimes) / 60) * 60;
    }
    axisEnd = Math.max(axisEnd, END_OF_DAY_MINUTES);
    if (axisEnd <= axisStart) axisEnd = axisStart + 60;
    const axisHeight =
        (axisEnd - axisStart) * PX_PER_MINUTE +
        (canManage && eventAddSlots.some((slot) => slot.isLast) ? 32 : 0);

    const cardStyleMinutes = (start, end) => ({
        top: `${(start - axisStart) * PX_PER_MINUTE}px`,
        minHeight: `${Math.max(
            (end - start) * PX_PER_MINUTE,
            MIN_CARD_HEIGHT
        )}px`,
    });

    const cardStyle = (startTime, endTime) =>
        cardStyleMinutes(toMinutes(startTime), toMinutes(endTime));

    const noteClusters = clusterOverlapping(
        logbook.notes.map((note) => ({
            note,
            start: toMinutes(note.start_time),
            end: toMinutes(note.end_time),
        }))
    );

    const [formEvent, setFormEvent] = useState(null);
    const [formStartTime, setFormStartTime] = useState("");
    const [formEndTime, setFormEndTime] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [showCopyForm, setShowCopyForm] = useState(false);
    const [deleteEventId, setDeleteEventId] = useState(null);
    const modalRef = useRef(null);
    const [adjustingEvent, setAdjustingEvent] = useState(null);
    const adjustingEventRef = useRef(false);

    const [formNote, setFormNote] = useState(null);
    const [showNoteForm, setShowNoteForm] = useState(false);
    const [deleteNoteId, setDeleteNoteId] = useState(null);
    const noteModalRef = useRef(null);

    const { delete: destroy, processing: deleting } = useForm();

    const [viewItem, setViewItem] = useState(null);
    const viewModalRef = useRef(null);
    const viewEventIndex =
        viewItem?.type === "event"
            ? logbook.events.findIndex(
                  (event) => event.id === viewItem.data.id
              )
            : -1;

    const openViewModal = (type, data) => {
        setViewItem({ type, data });
        viewModalRef.current.showModal();
    };

    const closeViewModal = () => {
        viewModalRef.current.close();
        setViewItem(null);
    };

    const navigateViewEvent = (direction) => {
        if (viewItem?.type !== "event") return;

        const currentIndex = logbook.events.findIndex(
            (event) => event.id === viewItem.data.id
        );
        if (currentIndex < 0) return;
        const nextEvent = logbook.events[currentIndex + direction];
        if (nextEvent) {
            setViewItem({ type: "event", data: nextEvent });
        }
    };

    const editFromView = (item) => {
        closeViewModal();
        if (item.type === "event") openEditForm(item.data);
        else openEditNoteForm(item.data);
    };

    const deleteFromView = (item) => {
        closeViewModal();
        if (item.type === "event") openDeleteModal(item.data.id);
        else openDeleteNoteModal(item.data.id);
    };

    const [noteGroup, setNoteGroup] = useState([]);
    const noteGroupModalRef = useRef(null);

    const openNoteGroup = (notes) => {
        setNoteGroup(notes);
        noteGroupModalRef.current.showModal();
    };

    const closeNoteGroup = () => {
        noteGroupModalRef.current.close();
        setNoteGroup([]);
    };

    const editNoteFromGroup = (note) => {
        closeNoteGroup();
        openEditNoteForm(note);
    };

    const deleteNoteFromGroup = (id) => {
        closeNoteGroup();
        openDeleteNoteModal(id);
    };

    const openCreateForm = (startTime = "", endTime = "") => {
        setFormEvent(null);
        setFormStartTime(startTime);
        setFormEndTime(endTime);
        setShowForm(true);
    };

    const openEditForm = (event) => {
        setFormEvent(event);
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setFormEvent(null);
    };

    const openDeleteModal = (id) => {
        setDeleteEventId(id);
        modalRef.current.showModal();
    };

    const closeDeleteModal = () => {
        modalRef.current.close();
        setDeleteEventId(null);
    };

    const handleDelete = () => {
        if (deleteEventId && !deleting) {
            destroy(
                route("logbooks.events.destroy", {
                    logbook: logbook.id,
                    event: deleteEventId,
                }),
                {
                    preserveScroll: true,
                    onSuccess: () => closeDeleteModal(),
                    onError: () => alert("Gagal menghapus acara."),
                }
            );
        }
    };

    const adjustEventTime = (event, startTime, endTime, direction) => {
        if (adjustingEventRef.current) return;

        adjustingEventRef.current = true;
        setAdjustingEvent({ id: event.id, direction });
        router.post(
            route("logbooks.events.update", {
                logbook: logbook.id,
                event: event.id,
            }),
            {
                name: event.name,
                start_time: startTime,
                end_time: endTime,
            },
            {
                preserveScroll: true,
                onError: (errors) => {
                    const message =
                        errors.start_time ||
                        Object.values(errors)[0] ||
                        "Gagal menyesuaikan waktu acara.";
                    alert(message);
                },
                onFinish: () => {
                    adjustingEventRef.current = false;
                    setAdjustingEvent(null);
                    setResizePreview(null);
                },
            }
        );
    };

    const getResizePreview = (resize, clientY) => {
        const delta = Math.round(
            (clientY - resize.startY) / PX_PER_MINUTE
        );
        const boundary = Math.max(
            resize.config.minBoundary,
            Math.min(
                resize.config.maxBoundary,
                resize.config.initialBoundary + delta
            )
        );
        const time = formatMinutes(boundary);

        return {
            boundary,
            time,
            updates: resize.config.updates.map(({ event, field }) => ({
                id: event.id,
                name: event.name,
                start_time:
                    field === "start_time"
                        ? time
                        : event.start_time.slice(0, 5),
                end_time:
                    field === "end_time"
                        ? time
                        : event.end_time.slice(0, 5),
            })),
        };
    };

    const beginEventResize = (e, event, edge, adjacentEvent = null) => {
        if (adjustingEventRef.current || eventResizeRef.current) return;

        const config = getResizeConfig(event, edge, adjacentEvent);
        if (!config || config.minBoundary >= config.maxBoundary) return;

        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        eventResizeRef.current = {
            pointerId: e.pointerId,
            startY: e.clientY,
            event,
            adjacentEvent,
            edge,
            config,
        };
        setResizePreview(config.updates.map(({ event }) => ({
            id: event.id,
            start_time: event.start_time.slice(0, 5),
            end_time: event.end_time.slice(0, 5),
        })));
    };

    const moveEventResize = (e) => {
        const resize = eventResizeRef.current;
        if (!resize || resize.pointerId !== e.pointerId) return;

        e.preventDefault();
        setResizePreview(getResizePreview(resize, e.clientY).updates);
    };

    const finishEventResize = (e, cancelled = false) => {
        const resize = eventResizeRef.current;
        if (!resize || resize.pointerId !== e.pointerId) return;

        eventResizeRef.current = null;
        if (cancelled) {
            setResizePreview(null);
            return;
        }

        const preview = getResizePreview(resize, e.clientY);
        if (preview.boundary === resize.config.initialBoundary) {
            setResizePreview(null);
            return;
        }

        if (resize.edge === "shared-start") {
            if (adjustingEventRef.current) {
                setResizePreview(null);
                return;
            }

            adjustingEventRef.current = true;
            setAdjustingEvent({
                id: resize.event.id,
                direction: "resize",
            });
            router.post(
                route("logbooks.events.resize-boundary", {
                    logbook: logbook.id,
                    event: resize.event.id,
                }),
                {
                    adjacent_event_id: resize.adjacentEvent.id,
                    boundary_time: preview.time,
                },
                {
                    preserveScroll: true,
                    onError: (errors) => {
                        alert(
                            errors.boundary_time ||
                                Object.values(errors)[0] ||
                                "Gagal menyesuaikan durasi acara."
                        );
                    },
                    onFinish: () => {
                        adjustingEventRef.current = false;
                        setAdjustingEvent(null);
                        setResizePreview(null);
                    },
                }
            );
            return;
        }

        const update = preview.updates[0];
        adjustEventTime(
            resize.event,
            update.start_time,
            update.end_time,
            "resize"
        );
    };

    const openCreateNoteForm = () => {
        setFormNote(null);
        setShowNoteForm(true);
    };

    const openEditNoteForm = (note) => {
        setFormNote(note);
        setShowNoteForm(true);
    };

    const closeNoteForm = () => {
        setShowNoteForm(false);
        setFormNote(null);
    };

    const openDeleteNoteModal = (id) => {
        setDeleteNoteId(id);
        noteModalRef.current.showModal();
    };

    const closeDeleteNoteModal = () => {
        noteModalRef.current.close();
        setDeleteNoteId(null);
    };

    const handleDeleteNote = () => {
        if (deleteNoteId && !deleting) {
            destroy(
                route("logbooks.notes.destroy", {
                    logbook: logbook.id,
                    note: deleteNoteId,
                }),
                {
                    preserveScroll: true,
                    onSuccess: () => closeDeleteNoteModal(),
                    onError: () => alert("Gagal menghapus keterangan."),
                }
            );
        }
    };

    return (
        <>
            <div className="grid grid-cols-2 gap-2 sm:gap-4 mt-6">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">Acara</h2>
                    {canManage && (
                        <div className="flex flex-wrap justify-end gap-2">
                            {latestCopyableDate && (
                                <button
                                    className="btn btn-sm btn-secondary"
                                    onClick={() => setShowCopyForm(true)}
                                >
                                    <FaCopy />
                                    <span className="hidden sm:flex">
                                        Salin Acara
                                    </span>
                                </button>
                            )}
                            <button
                                className="btn btn-sm btn-primary"
                                onClick={openCreateForm}
                            >
                                <FaPlus />
                                <span className="hidden sm:flex">
                                    Tambah Acara
                                </span>
                            </button>
                        </div>
                    )}
                </div>
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">Keterangan</h2>
                    {canManage && (
                        <button
                            className="btn btn-sm btn-primary"
                            onClick={openCreateNoteForm}
                        >
                            <FaPlus />
                            <span className="hidden sm:flex">
                                Tambah Keterangan
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {logbook.events.length === 0 && logbook.notes.length === 0 ? (
                <div className="mt-4 py-8 text-center text-sm opacity-70">
                    Belum ada acara atau keterangan.
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-2">
                    <div
                        className="relative"
                        style={{ height: `${axisHeight}px` }}
                    >
                        {canManage &&
                            eventAddSlots.map(
                                ({ start, end, isLast, eventStart }) => {
                                    const top = isLast
                                        ? (eventStart - axisStart) *
                                              PX_PER_MINUTE +
                                          Math.max(
                                              (start - eventStart) *
                                                  PX_PER_MINUTE,
                                              MIN_CARD_HEIGHT
                                          ) +
                                          8
                                        : ((start + end) / 2 - axisStart) *
                                          PX_PER_MINUTE;

                                    return (
                                        <button
                                            key={`${start}-${end}`}
                                            type="button"
                                            className={`btn btn-xs btn-primary absolute left-1/2 z-20 -translate-x-1/2 whitespace-nowrap ${
                                                isLast
                                                    ? ""
                                                    : "-translate-y-1/2"
                                            }`}
                                            style={{ top: `${top}px` }}
                                            onClick={() =>
                                                openCreateForm(
                                                    formatMinutes(start),
                                                    formatMinutes(end)
                                                )
                                            }
                                            disabled={
                                                adjustingEvent !== null ||
                                                resizePreview !== null
                                            }
                                            aria-label={`Tambah acara pukul ${formatMinutes(start)} sampai ${formatMinutes(end)}`}
                                        >
                                            <FaPlus />
                                            Tambah
                                        </button>
                                    );
                                }
                            )}
                        {eventsForDisplay.map((event, index) => {
                            const previousEvent = eventsForDisplay[index - 1];
                            const nextEvent = eventsForDisplay[index + 1];
                            const sharedStart =
                                previousEvent &&
                                toMinutes(previousEvent.end_time) ===
                                    toMinutes(event.start_time);
                            const sharedEnd =
                                nextEvent &&
                                toMinutes(event.end_time) ===
                                    toMinutes(nextEvent.start_time);
                            const startResizeConfig = getResizeConfig(
                                event,
                                sharedStart ? "shared-start" : "start",
                                previousEvent
                            );
                            const endResizeConfig = sharedEnd
                                ? null
                                : getResizeConfig(
                                      event,
                                      "end",
                                      nextEvent
                                  );
                            const canExpandUp =
                                previousEvent &&
                                toMinutes(previousEvent.end_time) <
                                    toMinutes(event.start_time);
                            const canExpandDown =
                                nextEvent &&
                                toMinutes(event.end_time) <
                                    toMinutes(nextEvent.start_time);

                            return (
                                <div
                                    key={event.id}
                                    className="card absolute left-0 right-0 bg-base-100 border border-base-300 shadow-sm overflow-hidden cursor-pointer"
                                    style={cardStyle(
                                        event.start_time,
                                        event.end_time
                                    )}
                                    onClick={() =>
                                        openViewModal("event", event)
                                    }
                                >
                                    {canManage && (
                                        <>
                                            <button
                                                type="button"
                                                className="absolute left-0 right-0 top-0 z-10 h-2 cursor-ns-resize touch-none border-0 bg-primary/20 p-0 hover:bg-primary/60"
                                                title={
                                                    sharedStart
                                                        ? "Ubah durasi dua acara"
                                                        : "Ubah waktu mulai acara"
                                                }
                                                aria-label={
                                                    sharedStart
                                                        ? `Ubah durasi ${previousEvent.name} dan ${event.name}`
                                                        : `Ubah waktu mulai ${event.name}`
                                                }
                                                disabled={
                                                    adjustingEvent !== null ||
                                                    !startResizeConfig ||
                                                    startResizeConfig.minBoundary >=
                                                        startResizeConfig.maxBoundary
                                                }
                                                onPointerDown={(e) =>
                                                    beginEventResize(
                                                        e,
                                                        event,
                                                        sharedStart
                                                            ? "shared-start"
                                                            : "start",
                                                        previousEvent
                                                    )
                                                }
                                                onPointerMove={
                                                    moveEventResize
                                                }
                                                onPointerUp={(e) =>
                                                    finishEventResize(e)
                                                }
                                                onPointerCancel={(e) =>
                                                    finishEventResize(e, true)
                                                }
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <span className="mx-auto block h-1 w-10 rounded bg-base-content/50" />
                                            </button>
                                            {!sharedEnd && (
                                                <button
                                                    type="button"
                                                    className="absolute left-0 right-0 z-10 h-2 cursor-ns-resize touch-none border-0 bg-primary/20 p-0 hover:bg-primary/60"
                                                    style={{
                                                        top: `${Math.max(
                                                            0,
                                                            (toMinutes(
                                                                event.end_time
                                                            ) -
                                                                toMinutes(
                                                                    event.start_time
                                                                )) *
                                                                PX_PER_MINUTE -
                                                                4
                                                        )}px`,
                                                    }}
                                                    title="Ubah waktu selesai acara"
                                                    aria-label={`Ubah waktu selesai ${event.name}`}
                                                    disabled={
                                                        adjustingEvent !== null ||
                                                        !endResizeConfig ||
                                                        endResizeConfig.minBoundary >=
                                                            endResizeConfig.maxBoundary
                                                    }
                                                    onPointerDown={(e) =>
                                                        beginEventResize(
                                                            e,
                                                            event,
                                                            "end",
                                                            nextEvent
                                                        )
                                                    }
                                                    onPointerMove={
                                                        moveEventResize
                                                    }
                                                    onPointerUp={(e) =>
                                                        finishEventResize(e)
                                                    }
                                                    onPointerCancel={(e) =>
                                                        finishEventResize(
                                                            e,
                                                            true
                                                        )
                                                    }
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                >
                                                    <span className="mx-auto block h-1 w-10 rounded bg-base-content/50" />
                                                </button>
                                            )}
                                        </>
                                    )}
                                    <div className="card-body p-2 sm:p-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <span className="text-xs opacity-60">
                                                    {event.start_time.slice(
                                                        0,
                                                        5
                                                    )}{" "}
                                                    -{" "}
                                                    {event.end_time.slice(
                                                        0,
                                                        5
                                                    )}
                                                </span>
                                                <p className="font-medium break-words">
                                                    {event.name}
                                                </p>
                                            </div>
                                            {canManage && (
                                                <div className="flex shrink-0 gap-1">
                                                    {canExpandUp && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-xs btn-outline"
                                                            title="Rapatkan ke acara sebelumnya"
                                                            aria-label={`Rapatkan ${event.name} ke acara sebelumnya`}
                                                            disabled={
                                                                adjustingEvent !==
                                                                    null ||
                                                                resizePreview !==
                                                                    null
                                                            }
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                adjustEventTime(
                                                                    event,
                                                                    previousEvent.end_time.slice(
                                                                        0,
                                                                        5
                                                                    ),
                                                                    event.end_time.slice(
                                                                        0,
                                                                        5
                                                                    ),
                                                                    "up"
                                                                );
                                                            }}
                                                        >
                                                            {adjustingEvent?.id ===
                                                                event.id &&
                                                            adjustingEvent.direction ===
                                                                "up" ? (
                                                                <span className="loading loading-spinner loading-xs"></span>
                                                            ) : (
                                                                <FaArrowUp />
                                                            )}
                                                        </button>
                                                    )}
                                                    {canExpandDown && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-xs btn-outline"
                                                            title="Rapatkan ke acara berikutnya"
                                                            aria-label={`Rapatkan ${event.name} ke acara berikutnya`}
                                                            disabled={
                                                                adjustingEvent !==
                                                                    null ||
                                                                resizePreview !==
                                                                    null
                                                            }
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                adjustEventTime(
                                                                    event,
                                                                    event.start_time.slice(
                                                                        0,
                                                                        5
                                                                    ),
                                                                    nextEvent.start_time.slice(
                                                                        0,
                                                                        5
                                                                    ),
                                                                    "down"
                                                                );
                                                            }}
                                                        >
                                                            {adjustingEvent?.id ===
                                                                event.id &&
                                                            adjustingEvent.direction ===
                                                                "down" ? (
                                                                <span className="loading loading-spinner loading-xs"></span>
                                                            ) : (
                                                                <FaArrowDown />
                                                            )}
                                                        </button>
                                                    )}
                                                    <button
                                                        className="btn btn-xs btn-success"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openEditForm(event);
                                                        }}
                                                    >
                                                        <FaEdit />
                                                    </button>
                                                    <button
                                                        className="btn btn-xs btn-error"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openDeleteModal(
                                                                event.id
                                                            );
                                                        }}
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div
                        className="relative"
                        style={{ height: `${axisHeight}px` }}
                    >
                        {noteClusters.map((cluster) => {
                            const isGroup = cluster.items.length > 1;
                            const first = cluster.items[0].note;
                            return (
                                <div
                                    key={
                                        isGroup
                                            ? `group-${cluster.start}-${cluster.end}`
                                            : first.id
                                    }
                                    className="card absolute left-0 right-0 bg-base-100 border border-base-300 shadow-sm overflow-hidden cursor-pointer"
                                    style={cardStyleMinutes(
                                        cluster.start,
                                        cluster.end
                                    )}
                                    onClick={() =>
                                        openNoteGroup(
                                            cluster.items.map(
                                                (item) => item.note
                                            )
                                        )
                                    }
                                >
                                    <div className="card-body p-2 sm:p-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-xs opacity-60">
                                                        {formatMinutes(
                                                            cluster.start
                                                        )}{" "}
                                                        -{" "}
                                                        {formatMinutes(
                                                            cluster.end
                                                        )}
                                                    </span>
                                                    {isGroup ? (
                                                        <span className="badge badge-primary badge-sm">
                                                            {
                                                                cluster.items
                                                                    .length
                                                            }{" "}
                                                            keterangan
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-outline badge-sm">
                                                            {noteCategoryLabel(
                                                                first.category
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                                {isGroup ? (
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {cluster.items.map(
                                                            (item) => (
                                                                <span
                                                                    key={
                                                                        item
                                                                            .note
                                                                            .id
                                                                    }
                                                                    className="badge badge-ghost badge-xs"
                                                                >
                                                                    {noteCategoryLabel(
                                                                        item
                                                                            .note
                                                                            .category
                                                                    )}
                                                                </span>
                                                            )
                                                        )}
                                                    </div>
                                                ) : (
                                                    <p className="whitespace-pre-line break-words">
                                                        {first.notes}
                                                    </p>
                                                )}
                                            </div>
                                            {canManage && !isGroup && (
                                                <div className="flex shrink-0 gap-1">
                                                    <button
                                                        className="btn btn-xs btn-success"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openEditNoteForm(
                                                                first
                                                            );
                                                        }}
                                                    >
                                                        <FaEdit />
                                                    </button>
                                                    <button
                                                        className="btn btn-xs btn-error"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openDeleteNoteModal(
                                                                first.id
                                                            );
                                                        }}
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {canManage && (
                <EventFormModal
                    show={showForm}
                    onClose={closeForm}
                    logbookId={logbook.id}
                    event={formEvent}
                    nameSuggestions={eventNameSuggestions}
                    eventTemplates={eventTemplates}
                    initialStartTime={formStartTime}
                    initialEndTime={formEndTime}
                />
            )}

            {canManage && (
                <CopyEventsModal
                    show={showCopyForm}
                    onClose={() => setShowCopyForm(false)}
                    logbookId={logbook.id}
                    latestDate={latestCopyableDate}
                />
            )}

            {canManage && (
                <NoteFormModal
                    show={showNoteForm}
                    onClose={closeNoteForm}
                    logbookId={logbook.id}
                    note={formNote}
                />
            )}

            <DetailModal
                modalRef={viewModalRef}
                onClose={closeViewModal}
                item={viewItem}
                canManage={canManage}
                onEdit={editFromView}
                onDelete={deleteFromView}
                hasPrevious={viewEventIndex > 0}
                hasNext={
                    viewEventIndex >= 0 &&
                    viewEventIndex < logbook.events.length - 1
                }
                onPrevious={() => navigateViewEvent(-1)}
                onNext={() => navigateViewEvent(1)}
            />

            <NotesGroupModal
                modalRef={noteGroupModalRef}
                onClose={closeNoteGroup}
                notes={noteGroup}
                canManage={canManage}
                onEdit={editNoteFromGroup}
                onDelete={deleteNoteFromGroup}
            />

            <DeleteModal
                modalRef={modalRef}
                onCancel={closeDeleteModal}
                onConfirm={handleDelete}
                title="acara"
                isDeleting={deleting}
            />

            <DeleteModal
                modalRef={noteModalRef}
                onCancel={closeDeleteNoteModal}
                onConfirm={handleDeleteNote}
                title="keterangan"
                isDeleting={deleting}
                id="delete_note_modal"
            />
        </>
    );
}
