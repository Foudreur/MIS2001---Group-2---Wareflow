import { useEffect, useState } from 'react';
import { GOOGLE_MAPS_API_KEY, WAREFLOW_LOCATION } from '@/config/googleMaps';
import { LoadScript, GoogleMap, Marker, DirectionsRenderer } from '@react-google-maps/api';
import { toast } from 'sonner';

interface DeliveryMapProps {
  deliveryAddresses: Array<{ lat: number; lng: number; label: string }>;
  onMarkerClick?: (address: { lat: number; lng: number; label: string }) => void;
  activeDelivery?: string | null;
}

const containerStyle = {
  width: '100%',
  height: '400px'
};

const LIBRARIES: ('places')[] = ['places'];

const DeliveryMap = ({ deliveryAddresses, onMarkerClick, activeDelivery }: DeliveryMapProps) => {
  const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);

  const calculateRoute = () => {
    if (!map || !window.google || deliveryAddresses.length === 0) return;

    const directionsService = new google.maps.DirectionsService();
    
    const waypoints = deliveryAddresses.map(addr => ({
      location: { lat: addr.lat, lng: addr.lng },
      stopover: true
    }));

    const request: google.maps.DirectionsRequest = {
      origin: WAREFLOW_LOCATION,
      destination: WAREFLOW_LOCATION,
      waypoints: waypoints,
      optimizeWaypoints: true,
      travelMode: google.maps.TravelMode.DRIVING
    };

    directionsService.route(request, (result, status) => {
      if (status === 'OK' && result) {
        setDirections(result);
        
        // Calculer les statistiques
        const route = result.routes[0];
        let totalDistance = 0;
        let totalDuration = 0;
        
        route.legs.forEach(leg => {
          totalDistance += leg.distance?.value || 0;
          totalDuration += leg.duration?.value || 0;
        });

        toast.success(
          `Itinéraire optimisé: ${(totalDistance / 1000).toFixed(1)} km - ${Math.round(totalDuration / 60)} min`
        );
      } else {
        toast.error('Impossible de calculer l\'itinéraire');
      }
    });
  };

  useEffect(() => {
    if (map && deliveryAddresses.length > 0) {
      calculateRoute();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, deliveryAddresses]);


  return (
    <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY} libraries={LIBRARIES}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={WAREFLOW_LOCATION}
        zoom={12}
        onLoad={setMap}
      >
        {/* Store marker */}
        <Marker
          position={WAREFLOW_LOCATION}
          label="🏪"
          title="Wareflow - Store"
        />

        {/* Markers des livraisons */}
        {deliveryAddresses.map((addr, index) => (
          <Marker
            key={index}
            position={{ lat: addr.lat, lng: addr.lng }}
            label={{
              text: (index + 1).toString(),
              color: activeDelivery === addr.label ? 'white' : 'black'
            }}
            title={addr.label}
            onClick={() => onMarkerClick && onMarkerClick(addr)}
            icon={{
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="20" cy="20" r="18" 
                    fill="${activeDelivery === addr.label ? '#10b981' : '#3b82f6'}" 
                    stroke="${activeDelivery === addr.label ? '#047857' : '#1d4ed8'}" 
                    stroke-width="2"/>
                  <text x="20" y="26" text-anchor="middle" 
                    fill="white" font-family="Arial" font-size="14" font-weight="bold">
                    ${index + 1}
                  </text>
                </svg>
              `)
            }}
          />
        ))}

        {/* Affichage de l'itinéraire optimisé */}
        {directions && (
          <DirectionsRenderer
            directions={directions}
            options={{
              suppressMarkers: false,
              polylineOptions: {
                strokeColor: '#3b82f6',
                strokeWeight: 4
              }
            }}
          />
        )}
      </GoogleMap>
    </LoadScript>
  );
};

export default DeliveryMap;
