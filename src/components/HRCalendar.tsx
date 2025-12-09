import React, { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Employee } from '@/data/employees';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  type: 'leave' | 'work';
  employeeId: string;
  reason?: string;
}

interface HRCalendarProps {
  employees: Employee[];
}

const HRCalendar: React.FC<HRCalendarProps> = ({ employees }) => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [newLeaveDate, setNewLeaveDate] = useState<{ start: Date; end: Date } | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [leaveReason, setLeaveReason] = useState<string>('vacation');

  // Load events from localStorage on component mount
  useEffect(() => {
    const storedEvents = localStorage.getItem('wareflow_calendar_events');
    if (storedEvents) {
      const parsedEvents = JSON.parse(storedEvents).map((event: any) => ({
        ...event,
        start: new Date(event.start),
        end: new Date(event.end),
      }));
      setEvents(parsedEvents);
    } else {
      // Create some sample events for demonstration
      const sampleEvents: CalendarEvent[] = [
        {
          id: '1',
          title: 'Gabriel Dupont - Congé Payé',
          start: new Date(2025, 11, 7), // December 7, 2025
          end: new Date(2025, 11, 9),
          type: 'leave',
          employeeId: '1',
          reason: 'vacation',
        },
        {
          id: '2',
          title: 'Sophie Martin - Shift Matin',
          start: new Date(2025, 11, 8, 9, 0),
          end: new Date(2025, 11, 8, 17, 0),
          type: 'work',
          employeeId: '2',
        },
      ];
      setEvents(sampleEvents);
      localStorage.setItem('wareflow_calendar_events', JSON.stringify(sampleEvents));
    }
  }, []);

  // Save events to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('wareflow_calendar_events', JSON.stringify(events));
  }, [events]);

  // Custom styling for events
  const eventStyleGetter = (event: CalendarEvent) => {
    const backgroundColor = event.type === 'leave' ? '#e74c3c' : '#2ecc71';
    const borderColor = event.type === 'leave' ? '#c0392b' : '#27ae60';
    
    return {
      style: {
        backgroundColor,
        borderRadius: '4px',
        opacity: 0.9,
        color: 'white',
        border: `2px solid ${borderColor}`,
        fontSize: '12px',
        fontWeight: 'bold',
      }
    };
  };

  // Handle clicking on an event (employee details)
  const handleSelectEvent = (event: CalendarEvent) => {
    const employee = employees.find(e => e.id === event.employeeId);
    if (employee) {
      setSelectedEmployee(employee);
    }
  };

  // Handle clicking on an empty slot (add leave)
  const handleSelectSlot = ({ start, end }: { start: Date; end: Date }) => {
    setNewLeaveDate({ start, end });
    setShowLeaveModal(true);
  };

  // Add a new leave event
  const handleAddLeave = () => {
    if (!selectedEmployeeId || !newLeaveDate) {
      toast.error('Please select an employee and date range');
      return;
    }

    const employee = employees.find(e => e.id === selectedEmployeeId);
    if (!employee) {
      toast.error('Employee not found');
      return;
    }

    const reasonLabels: Record<string, string> = {
      vacation: 'Congé Payé',
      sick: 'Maladie',
      unpaid: 'Sans Solde',
    };

    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title: `${employee.firstName} ${employee.lastName} - ${reasonLabels[leaveReason]}`,
      start: newLeaveDate.start,
      end: newLeaveDate.end,
      type: 'leave',
      employeeId: selectedEmployeeId,
      reason: leaveReason,
    };

    setEvents(prev => [...prev, newEvent]);
    setShowLeaveModal(false);
    setSelectedEmployeeId('');
    setLeaveReason('vacation');
    setNewLeaveDate(null);
    toast.success('Leave added successfully');
  };

  const getLeaveBadge = (reason: string) => {
    const variants: Record<string, 'default' | 'destructive' | 'secondary'> = {
      vacation: 'default',
      sick: 'destructive',
      unpaid: 'secondary',
    };
    
    const labels: Record<string, string> = {
      vacation: 'Congé Payé',
      sick: 'Maladie',
      unpaid: 'Sans Solde',
    };

    return <Badge variant={variants[reason] || 'default'}>{labels[reason]}</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            📅 Calendrier des Ressources Humaines
          </CardTitle>
          <p className="text-muted-foreground">
            Visualisez les congés et les horaires de travail. Cliquez sur un employé pour voir ses détails ou sur une journée vide pour ajouter un congé.
          </p>
        </CardHeader>
        <CardContent>
          <div style={{ height: '600px' }}>
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              selectable={true}
              onSelectEvent={handleSelectEvent}
              onSelectSlot={handleSelectSlot}
              eventPropGetter={eventStyleGetter}
              views={['month', 'week', 'day']}
              messages={{
                next: 'Suivant',
                previous: 'Précédent',
                today: 'Aujourd\'hui',
                month: 'Mois',
                week: 'Semaine',
                day: 'Jour',
                agenda: 'Agenda',
                date: 'Date',
                time: 'Heure',
                event: 'Événement',
                noEventsInRange: 'Aucun événement dans cette période',
                showMore: (total) => `+${total} événement(s)`,
              }}
              culture="en-US"
            />
          </div>
        </CardContent>
      </Card>

      {/* Employee Details Modal */}
      <Dialog open={!!selectedEmployee} onOpenChange={() => setSelectedEmployee(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Détails de l'Employé</DialogTitle>
            <DialogDescription>
              Informations complètes pour {selectedEmployee?.firstName} {selectedEmployee?.lastName}
            </DialogDescription>
          </DialogHeader>
          
          {selectedEmployee && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold">Nom Complet</Label>
                  <p>{selectedEmployee.firstName} {selectedEmployee.lastName}</p>
                </div>
                <div>
                  <Label className="font-semibold">Email</Label>
                  <p>{selectedEmployee.email}</p>
                </div>
                <div>
                  <Label className="font-semibold">Poste</Label>
                  <p>{selectedEmployee.roleTitle}</p>
                </div>
                <div>
                  <Label className="font-semibold">Département</Label>
                  <p>{selectedEmployee.department}</p>
                </div>
                <div>
                  <Label className="font-semibold">Salaire</Label>
                  <p>{selectedEmployee.salary}€/mois</p>
                </div>
                <div>
                  <Label className="font-semibold">Date d'Embauche</Label>
                  <p>{new Date(selectedEmployee.hireDate).toLocaleDateString('fr-FR')}</p>
                </div>
                <div>
                  <Label className="font-semibold">Horaires</Label>
                  <p>{selectedEmployee.schedule}</p>
                </div>
                <div>
                  <Label className="font-semibold">Congés</Label>
                  <p>{selectedEmployee.usedVacationDays}/{selectedEmployee.vacationDays} jours utilisés</p>
                </div>
              </div>
              
              <div>
                <Label className="font-semibold">Congés à venir</Label>
                <div className="mt-2 space-y-2">
                  {events
                    .filter(event => event.employeeId === selectedEmployee.id && event.type === 'leave')
                    .map(event => (
                      <div key={event.id} className="flex items-center justify-between p-2 border rounded">
                        <span>
                          {event.start.toLocaleDateString('fr-FR')} - {event.end.toLocaleDateString('fr-FR')}
                        </span>
                        {event.reason && getLeaveBadge(event.reason)}
                      </div>
                    ))
                  }
                  {events.filter(event => event.employeeId === selectedEmployee.id && event.type === 'leave').length === 0 && (
                    <p className="text-muted-foreground text-sm">Aucun congé programmé</p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button onClick={() => setSelectedEmployee(null)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Leave Modal */}
      <Dialog open={showLeaveModal} onOpenChange={setShowLeaveModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un Congé</DialogTitle>
            <DialogDescription>
              Déclarer une période de non-travail pour un employé
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {newLeaveDate && (
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <Label>Date de début</Label>
                  <p>{newLeaveDate.start.toLocaleDateString('fr-FR')}</p>
                </div>
                <div>
                  <Label>Date de fin</Label>
                  <p>{newLeaveDate.end.toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="employee-select">Employé</Label>
              <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un employé" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map(employee => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.firstName} {employee.lastName} - {employee.roleTitle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="leave-reason">Type de congé</Label>
              <Select value={leaveReason} onValueChange={setLeaveReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Type de congé" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vacation">Congé Payé</SelectItem>
                  <SelectItem value="sick">Maladie</SelectItem>
                  <SelectItem value="unpaid">Sans Solde</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLeaveModal(false)}>
              Annuler
            </Button>
            <Button onClick={handleAddLeave}>
              Confirmer le Congé
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HRCalendar;