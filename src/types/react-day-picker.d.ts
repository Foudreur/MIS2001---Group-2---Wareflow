import 'react-day-picker';

declare module 'react-day-picker' {
  interface CustomComponents {
    dayContent?: (props: DayContentProps) => React.ReactNode;
    // Ajouter d'autres surcharges au besoin
  }
}