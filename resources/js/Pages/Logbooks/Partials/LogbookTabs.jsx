import React, { useRef, useState } from "react";
import LogbookDetail from "./LogbookDetail";
import GuestBookList from "./GuestBookList";
import EventTemplateList from "./EventTemplateList";

export default function LogbookTabs({
    logbook,
    canManage,
    latestCopyableDate,
    eventNameSuggestions = [],
    eventTemplates = [],
}) {
    const [activeTab, setActiveTab] = useState("events");
    const eventsTabRef = useRef(null);
    const guestBooksTabRef = useRef(null);
    const templatesTabRef = useRef(null);
    const tabs = [
        { id: "events", ref: eventsTabRef },
        { id: "guestBooks", ref: guestBooksTabRef },
        { id: "templates", ref: templatesTabRef },
    ];
    const idPrefix = `logbook-${logbook.id}`;

    const switchTabWithArrow = (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

        event.preventDefault();
        const currentIndex = tabs.findIndex((tab) => tab.id === activeTab);
        const offset = event.key === "ArrowRight" ? 1 : -1;
        const nextTab =
            tabs[(currentIndex + offset + tabs.length) % tabs.length];
        setActiveTab(nextTab.id);
        nextTab.ref.current?.focus();
    };

    return (
        <div className="mt-6">
            <div
                className="flex border-b border-base-300"
                role="tablist"
                aria-label="Bagian logbook"
            >
                <button
                    ref={eventsTabRef}
                    type="button"
                    id={`${idPrefix}-events-tab`}
                    role="tab"
                    aria-selected={activeTab === "events"}
                    aria-controls={`${idPrefix}-events-panel`}
                    tabIndex={activeTab === "events" ? 0 : -1}
                    className={`border-b-2 px-4 py-2 font-medium ${
                        activeTab === "events"
                            ? "border-primary text-primary"
                            : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    onClick={() => setActiveTab("events")}
                    onKeyDown={switchTabWithArrow}
                >
                    Acara
                </button>
                <button
                    ref={guestBooksTabRef}
                    type="button"
                    id={`${idPrefix}-guest-books-tab`}
                    role="tab"
                    aria-selected={activeTab === "guestBooks"}
                    aria-controls={`${idPrefix}-guest-books-panel`}
                    tabIndex={activeTab === "guestBooks" ? 0 : -1}
                    className={`border-b-2 px-4 py-2 font-medium ${
                        activeTab === "guestBooks"
                            ? "border-primary text-primary"
                            : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    onClick={() => setActiveTab("guestBooks")}
                    onKeyDown={switchTabWithArrow}
                >
                    Buku Tamu
                </button>
                <button
                    ref={templatesTabRef}
                    type="button"
                    id={`${idPrefix}-templates-tab`}
                    role="tab"
                    aria-selected={activeTab === "templates"}
                    aria-controls={`${idPrefix}-templates-panel`}
                    tabIndex={activeTab === "templates" ? 0 : -1}
                    className={`border-b-2 px-4 py-2 font-medium ${
                        activeTab === "templates"
                            ? "border-primary text-primary"
                            : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    onClick={() => setActiveTab("templates")}
                    onKeyDown={switchTabWithArrow}
                >
                    Template Acara
                </button>
            </div>

            <div
                id={`${idPrefix}-events-panel`}
                role="tabpanel"
                aria-labelledby={`${idPrefix}-events-tab`}
                tabIndex={0}
                hidden={activeTab !== "events"}
            >
                <LogbookDetail
                    logbook={logbook}
                    latestCopyableDate={latestCopyableDate}
                    eventNameSuggestions={eventNameSuggestions}
                    eventTemplates={eventTemplates}
                />
            </div>
            <div
                id={`${idPrefix}-guest-books-panel`}
                role="tabpanel"
                aria-labelledby={`${idPrefix}-guest-books-tab`}
                tabIndex={0}
                hidden={activeTab !== "guestBooks"}
            >
                <GuestBookList logbook={logbook} canManage={canManage} />
            </div>
            <div
                id={`${idPrefix}-templates-panel`}
                role="tabpanel"
                aria-labelledby={`${idPrefix}-templates-tab`}
                tabIndex={0}
                hidden={activeTab !== "templates"}
            >
                <EventTemplateList
                    logbook={logbook}
                    eventTemplates={eventTemplates}
                    canManage={canManage}
                />
            </div>
        </div>
    );
}
