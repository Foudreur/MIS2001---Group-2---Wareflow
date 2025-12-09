import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { db } from '@/lib/db';

const VacationPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [employee, setEmployee] = useState(null);
  const [vacationDays, setVacationDays] = useState([]);
  const [selectedDates, setSelectedDates] = useState([]);

  useEffect(() => {
    const loadEmployee = async () => {
      const emp = await db.employees.get(id);
      setEmployee(emp);
      
      const vacations = await db.vacationRequests
        .where('employeeId')
        .equals(id)
        .toArray();
      
      setVacationDays(vacations.map(v => new Date(v.startDate)));
    };

    loadEmployee();
  }, [id]);

  const handleSave = async () => {
    try {
      // Delete old vacations
      await db.vacationRequests
        .where('employeeId')
        .equals(id)
        .delete();
      
      // Add new vacations
      await Promise.all(
        selectedDates.map(date => 
          db.vacationRequests.add({
            employeeId: id,
            startDate: date,
            endDate: date,
            status: 'approved',
            approvedBy: user.id,
            approvedAt: new Date().toISOString(),
            days: 1,
            createdAt: new Date()
          })
        )
      );

      toast.success('Congés mis à jour avec succès');
      navigate('/hr');
    } catch (error) {
      toast.error('Erreur lors de la mise à jour des congés');
    }
  };

  if (!employee) return null;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Gestion des congés pour {employee.firstName} {employee.lastName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label>Sélectionner les jours de congé</Label>
              <Calendar
                mode="multiple"
                selected={selectedDates}
                onSelect={setSelectedDates}
                className="rounded-md border"
              />
            </div>
            
            <div className="space-y-4">
              <div>
                <Label>Congés restants</Label>
                <p>{employee.vacationDays - employee.usedVacationDays} jours</p>
              </div>
              
              <div>
                <Label>Jours sélectionnés</Label>
                <div className="space-y-2 mt-2">
                  {selectedDates.map(date => (
                    <p key={date.toISOString()}>
                      {date.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end gap-4">
            <Button variant="outline" onClick={() => navigate('/hr')}>
              Annuler
            </Button>
            <Button onClick={handleSave}>
              Enregistrer
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VacationPage;