<?php
namespace App\Services;

use App\Models\LogbookEvent;
use App\Models\Transmission;
use App\Repositories\GuestBookRepository;
use App\Repositories\LogbookEventRepository;
use App\Repositories\LogbookEventTemplateRepository;
use App\Repositories\LogbookNoteRepository;
use App\Repositories\LogbookPowerRepository;
use App\Repositories\LogbookRepository;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class LogbookService
{
    protected $logbookRepo;
    protected $logbookEventRepo;
    protected $logbookEventTemplateRepo;
    protected $logbookNoteRepo;
    protected $logbookPowerRepo;
    protected $guestBookRepo;

    public function __construct(
        LogbookRepository $logbookRepo,
        LogbookEventRepository $logbookEventRepo,
        LogbookEventTemplateRepository $logbookEventTemplateRepo,
        LogbookNoteRepository $logbookNoteRepo,
        LogbookPowerRepository $logbookPowerRepo,
        GuestBookRepository $guestBookRepo
    ) {
        $this->logbookRepo = $logbookRepo;
        $this->logbookEventRepo = $logbookEventRepo;
        $this->logbookEventTemplateRepo = $logbookEventTemplateRepo;
        $this->logbookNoteRepo = $logbookNoteRepo;
        $this->logbookPowerRepo = $logbookPowerRepo;
        $this->guestBookRepo = $guestBookRepo;
    }

    public function getAccessibleTransmissions($user)
    {
        if ($user->hasRole('koordinator')) {
            return Transmission::where('koordinator_id', $user->id)->orderBy('name')->get();
        }

        if ($user->hasRole('operator')) {
            return $user->transmissions()->orderBy('name')->get();
        }

        return Transmission::orderBy('name')->get();
    }

    public function getAll($user, $transmissionIds, $perPage, $sortField, $sortDirection)
    {
        if ($user->hasAnyRole(['operator', 'koordinator']) && !$user->hasAnyRole(['admin', 'ketua tim', 'teknisi'])) {
            $accessibleIds = $this->getAccessibleTransmissions($user)->pluck('id')->all();
            $transmissionIds = empty($transmissionIds)
                ? $accessibleIds
                : array_values(array_intersect($transmissionIds, $accessibleIds));
        }

        return $this->logbookRepo->all($transmissionIds, $perPage, $sortField, $sortDirection);
    }

    public function getById($id)
    {
        return $this->logbookRepo->find($id);
    }

    public function getByTransmissionAndDate($transmissionId, $tanggal)
    {
        return $this->logbookRepo->findByTransmissionAndDate($transmissionId, $tanggal);
    }

    public function create($transmissionId, $tanggal)
    {
        if ($this->logbookRepo->existsForDate($transmissionId, $tanggal)) {
            return null;
        }

        return $this->logbookRepo->create([
            'transmission_id' => $transmissionId,
            'tanggal' => $tanggal,
        ]);
    }

    public function addEvent($logbookId, $name, $startTime, $endTime)
    {
        if ($this->logbookEventRepo->overlaps($logbookId, $startTime, $endTime)) {
            return null;
        }

        return $this->logbookEventRepo->create([
            'logbook_id' => $logbookId,
            'name' => $name,
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    public function updateEvent($event, $name, $startTime, $endTime)
    {
        if ($this->logbookEventRepo->overlaps($event->logbook_id, $startTime, $endTime, $event->id)) {
            return null;
        }

        return $this->logbookEventRepo->update($event, [
            'name' => $name,
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    public function resizeAdjacentEvents($logbookId, $eventId, $adjacentEventId, $boundaryTime)
    {
        return DB::transaction(function () use ($logbookId, $eventId, $adjacentEventId, $boundaryTime) {
            $events = LogbookEvent::where('logbook_id', $logbookId)
                ->orderBy('start_time')
                ->lockForUpdate()
                ->get();

            $eventIndex = $events->search(fn ($event) => $event->id === (int) $eventId);
            $adjacentIndex = $events->search(fn ($event) => $event->id === (int) $adjacentEventId);

            if ($eventIndex === false || $adjacentIndex === false) {
                return null;
            }

            $boundaryMinutes = $this->timeToMinutes($boundaryTime);
            $event = $events[$eventIndex];
            $adjacentEvent = $events[$adjacentIndex];

            if ($adjacentIndex === $eventIndex - 1) {
                $currentBoundary = $this->timeToMinutes($event->start_time);
                if (
                    $this->timeToMinutes($adjacentEvent->end_time) !== $currentBoundary ||
                    $boundaryMinutes <= $this->timeToMinutes($adjacentEvent->start_time) ||
                    $boundaryMinutes >= $this->timeToMinutes($event->end_time)
                ) {
                    return null;
                }

                $adjacentEvent->update(['end_time' => $boundaryTime]);
                $event->update(['start_time' => $boundaryTime]);
                return true;
            }

            if ($adjacentIndex === $eventIndex + 1) {
                $currentBoundary = $this->timeToMinutes($event->end_time);
                if (
                    $currentBoundary !== $this->timeToMinutes($adjacentEvent->start_time) ||
                    $boundaryMinutes <= $this->timeToMinutes($event->start_time) ||
                    $boundaryMinutes >= $this->timeToMinutes($adjacentEvent->end_time)
                ) {
                    return null;
                }

                $event->update(['end_time' => $boundaryTime]);
                $adjacentEvent->update(['start_time' => $boundaryTime]);
                return true;
            }

            return null;
        });
    }

    private function timeToMinutes($time)
    {
        [$hours, $minutes] = explode(':', Carbon::parse($time)->format('H:i'));
        return ((int) $hours * 60) + (int) $minutes;
    }

    public function deleteEvent($event)
    {
        return $this->logbookEventRepo->delete($event);
    }

    public function getEventNameSuggestions($transmissionId)
    {
        return $this->logbookEventRepo->distinctNamesByTransmissionId($transmissionId);
    }

    public function getEventTemplates($transmissionId)
    {
        return $this->logbookEventTemplateRepo->allByTransmissionId($transmissionId);
    }

    public function createEventTemplate($transmissionId, $name, $startTime, $endTime)
    {
        return $this->logbookEventTemplateRepo->create([
            'transmission_id' => $transmissionId,
            'name' => $name,
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    public function updateEventTemplate($template, $name, $startTime, $endTime)
    {
        return $this->logbookEventTemplateRepo->update($template, [
            'name' => $name,
            'start_time' => $startTime,
            'end_time' => $endTime,
        ]);
    }

    public function deleteEventTemplate($template)
    {
        return $this->logbookEventTemplateRepo->delete($template);
    }

    public function addNote($logbookId, $category, $startTime, $endTime, $notes)
    {
        return $this->logbookNoteRepo->create([
            'logbook_id' => $logbookId,
            'category' => $category,
            'start_time' => $startTime,
            'end_time' => $endTime,
            'notes' => $notes,
        ]);
    }

    public function updateNote($note, $category, $startTime, $endTime, $notes)
    {
        return $this->logbookNoteRepo->update($note, [
            'category' => $category,
            'start_time' => $startTime,
            'end_time' => $endTime,
            'notes' => $notes,
        ]);
    }

    public function deleteNote($note)
    {
        return $this->logbookNoteRepo->delete($note);
    }

    public function addPower($logbookId, $power)
    {
        return $this->logbookPowerRepo->create([
            'logbook_id' => $logbookId,
            'power' => $power,
        ]);
    }

    public function deletePower($power)
    {
        return $this->logbookPowerRepo->delete($power);
    }

    public function addGuestBook($logbookId, $name, $institution, $purpose, $phone, $timeIn, $timeOut, $notes)
    {
        return $this->guestBookRepo->create([
            'logbook_id' => $logbookId,
            'name' => $name,
            'institution' => $institution,
            'purpose' => $purpose,
            'phone' => $phone,
            'time_in' => $timeIn,
            'time_out' => $timeOut,
            'notes' => $notes,
        ]);
    }

    public function updateGuestBook($guestBook, $name, $institution, $purpose, $phone, $timeIn, $timeOut, $notes)
    {
        return $this->guestBookRepo->update($guestBook, [
            'name' => $name,
            'institution' => $institution,
            'purpose' => $purpose,
            'phone' => $phone,
            'time_in' => $timeIn,
            'time_out' => $timeOut,
            'notes' => $notes,
        ]);
    }

    public function deleteGuestBook($guestBook)
    {
        return $this->guestBookRepo->delete($guestBook);
    }

    public function getCopyableLogbooksInMonth($logbook, $month)
    {
        $start = Carbon::createFromFormat('Y-m-d', $month . '-01')->startOfDay();
        $end = $start->copy()->endOfMonth();

        return $this->logbookRepo
            ->listOtherForTransmissionBetween($logbook->transmission_id, $logbook->id, $start->toDateString(), $end->toDateString())
            ->map(fn ($source) => [
                'id' => $source->id,
                'tanggal' => $source->tanggal->format('Y-m-d'),
            ])
            ->values();
    }

    public function getLatestCopyableDate($logbook)
    {
        $latest = $this->logbookRepo->latestOtherDateForTransmission($logbook->transmission_id, $logbook->id);

        return $latest ? Carbon::parse($latest)->format('Y-m-d') : null;
    }

    public function copyEvents($logbook, $sourceLogbookId)
    {
        $source = $this->logbookRepo->find($sourceLogbookId);
        if (!$source || $source->id === $logbook->id || $source->transmission_id !== $logbook->transmission_id) {
            return null;
        }

        $copied = 0;
        $skipped = 0;

        foreach ($source->events as $event) {
            if ($this->logbookEventRepo->overlaps($logbook->id, $event->start_time, $event->end_time)) {
                $skipped++;
                continue;
            }

            $this->logbookEventRepo->create([
                'logbook_id' => $logbook->id,
                'name' => $event->name,
                'start_time' => $event->start_time,
                'end_time' => $event->end_time,
            ]);
            $copied++;
        }

        return ['copied' => $copied, 'skipped' => $skipped];
    }

    public function canSign($logbook, $user)
    {
        if ($logbook->petugasList->contains('id', $user->id)) {
            return false;
        }

        if ($user->id === $logbook->transmission->koordinator_id) {
            return true;
        }

        return DB::table('user_transmissions')
            ->where('transmission_id', $logbook->transmission_id)
            ->where('user_id', $user->id)
            ->exists();
    }

    public function sign($logbook, $user)
    {
        if (!$this->canSign($logbook, $user)) {
            return null;
        }

        return $this->logbookRepo->addSigner($logbook, $user->id);
    }
}