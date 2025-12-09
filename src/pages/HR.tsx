import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Calendar, DollarSign, Briefcase, Plus, Search } from 'lucide-react';
import { EMPLOYEES, Employee } from '@/data/employees';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import HRCalendar from '@/components/HRCalendar';

const HR = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [editingSalary, setEditingSalary] = useState<string>('');

  useEffect(() => {
    const stored = localStorage.getItem('wareflow_employees');
    if (stored) {
      setEmployees(JSON.parse(stored));
    } else {
      setEmployees(EMPLOYEES);
      localStorage.setItem('wareflow_employees', JSON.stringify(EMPLOYEES));
    }
  }, []);

  const filteredEmployees = employees.filter(
    (e) =>
      e.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSalaryUpdate = (employeeId: string, newSalary: number) => {
    if (user?.role !== 'director') {
      toast.error('Only the director can modify salaries');
      return;
    }

    const updated = employees.map((e) => (e.id === employeeId ? { ...e, salary: newSalary } : e));
    setEmployees(updated);
    localStorage.setItem('wareflow_employees', JSON.stringify(updated));
    toast.success('Salary updated');
    setSelectedEmployee(null);
  };

  const getRoleBadge = (role: string) => {
    const variants: Record<string, 'default' | 'warning' | 'success'> = {
      director: 'default',
      manager: 'warning',
      delivery: 'success',
      cashier: 'success',
      sales: 'success',
      support: 'success',
    };
    return <Badge variant={variants[role] || 'default'}>{role}</Badge>;
  };

  const totalPayroll = employees.reduce((sum, e) => sum + e.salary, 0);
  const totalVacationDays = employees.reduce((sum, e) => sum + e.vacationDays, 0);
  const usedVacationDays = employees.reduce((sum, e) => sum + e.usedVacationDays, 0);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Human Resources Management</h1>
          <p className="text-muted-foreground mt-1">Manage your team, salaries and leave</p>
        </div>
        <Button disabled>
          <Plus className="mr-2 h-4 w-4" />
          Add Employee
        </Button>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Employés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{employees.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Masse Salariale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPayroll.toLocaleString()}€</div>
            <p className="text-xs text-muted-foreground">par mois</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Congés Totaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalVacationDays}</div>
            <p className="text-xs text-muted-foreground">jours disponibles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Congés Utilisés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usedVacationDays}</div>
            <p className="text-xs text-muted-foreground">jours pris</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Navigation */}
      <Tabs defaultValue="calendar" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="calendar">
            <Calendar className="mr-2 h-4 w-4" />
            Calendrier
          </TabsTrigger>
          <TabsTrigger value="employees">
            <Users className="mr-2 h-4 w-4" />
            Liste des Employés
          </TabsTrigger>
        </TabsList>

        {/* Calendar Tab */}
        <TabsContent value="calendar" className="space-y-4">
          <HRCalendar employees={employees} />
        </TabsContent>

        {/* Employees List Tab */}
        <TabsContent value="employees" className="space-y-4">
          {/* Search */}
          <Card>
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher un employé..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          {/* Employees Table */}
          <Card>
            <CardHeader>
              <CardTitle>Équipe Wareflow</CardTitle>
              <CardDescription>{filteredEmployees.length} employé(s)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredEmployees.map((employee) => (
                  <div
                    key={employee.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div>
                          <h3 className="font-semibold">
                            {employee.firstName} {employee.lastName}
                          </h3>
                          <p className="text-sm text-muted-foreground">{employee.email}</p>
                        </div>
                        {getRoleBadge(employee.role)}
                      </div>
                      <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                        <span>{employee.roleTitle}</span>
                        <span>•</span>
                        <span>{employee.department}</span>
                        <span>•</span>
                        <span>{employee.schedule}</span>
                      </div>
                    </div>

                    <div className="text-right space-y-1">
                      <div className="font-bold text-lg">{employee.salary}€/mois</div>
                      <div className="text-sm text-muted-foreground">
                        Congés: {employee.usedVacationDays}/{employee.vacationDays}
                      </div>
                      {user?.role === 'director' && (
                        <Dialog
                          open={selectedEmployee?.id === employee.id}
                          onOpenChange={(open) => {
                            if (open) {
                              setSelectedEmployee(employee);
                              setEditingSalary(employee.salary.toString());
                            } else {
                              setSelectedEmployee(null);
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              Modifier Salaire
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>
                                Modifier le salaire de {employee.firstName} {employee.lastName}
                              </DialogTitle>
                              <DialogDescription>
                                Salaire actuel: {employee.salary}€/mois
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="salary">Nouveau salaire (€/mois)</Label>
                                <Input
                                  id="salary"
                                  type="number"
                                  value={editingSalary}
                                  onChange={(e) => setEditingSalary(e.target.value)}
                                  placeholder="2000"
                                />
                              </div>
                              <Button
                                onClick={() => handleSalaryUpdate(employee.id, parseInt(editingSalary))}
                                className="w-full"
                              >
                                Confirmer
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default HR;
