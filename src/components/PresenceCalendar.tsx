import { Calendar } from "@/components/ui/calendar";
import type { DayContentProps } from "react-day-picker";
import { VacationRequest } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";

export const PresenceCalendar = () => {
  const { data: vacations } = useQuery({
    queryKey: ['vacations'],
    queryFn: async () => {
    const requests = await db.vacationRequests.toArray();
    const employees = await db.employees.toArray();
    
    return requests.map(request => {
      const employee = employees.find(e => e.id === request.employeeId);
      return {
        ...request,
        employeeName: employee ? `${employee.firstName} ${employee.lastName}` : 'Inconnu'
      };
    });
  },
});

  const getDateStatus = (date: Date) => {
    console.log('Checking date:', date);
    const dayVacations = vacations?.filter((v) => {
      console.log('Vacation:', v);
      const dateTime = date.getTime();
      const startTime = new Date(v.startDate).getTime();
      const endTime = new Date(v.endDate).getTime();
      return dateTime >= startTime && dateTime <= endTime;
    }) || [];
    console.log('Found vacations:', dayVacations);

    return {
      date,
      vacations: dayVacations,
      count: dayVacations.length
    };
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Calendrier des présences</h3>
      <Calendar
        className="rounded-md border"
        components={{
          dayContent: ({ date }) => {
            const status = getDateStatus(date);
            return (
              <div className="relative">
                <span>{date.getDate()}</span>
                {status.count > 0 && (
                  <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0">
                    {status.count}
                  </Badge>
                )}
              </div>
            );
          }
        }}
      />
      
      <div className="mt-4">
        <h4 className="text-sm font-medium mb-2">Légende :</h4>
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <Badge variant="destructive" className="mr-2 h-4 w-4 p-0" />
            <span className="text-sm">Congés</span>
          </div>
        </div>
      </div>
    </div>
  );
};