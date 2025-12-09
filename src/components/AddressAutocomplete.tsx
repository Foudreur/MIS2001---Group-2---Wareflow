import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface AddressAutocompleteProps {
  value: string;
  onChange: (address: string, lat?: number, lng?: number) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
}

const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  value,
  onChange,
  label = "Delivery Address",
  placeholder = "Enter full address",
  required = false
}) => {
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Use useCallback to stabilize the place changed handler
  const handlePlaceChanged = useCallback(() => {
    if (autocompleteRef.current) {
      const place = autocompleteRef.current.getPlace();
      
      if (place.formatted_address) {
        // Extract coordinates if available
        if (place.geometry?.location) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          onChange(place.formatted_address, lat, lng);
        } else {
          // If no coordinates, just update the address
          onChange(place.formatted_address);
        }
      }
    }
  }, [onChange]);

  // Use useCallback to stabilize the initialization function
  const initializeAutocomplete = useCallback(() => {
    if (window.google && window.google.maps && window.google.maps.places) {
      setIsScriptLoaded(true);
      
      // Initialize autocomplete if input is available
      if (inputRef.current && !autocompleteRef.current) {
        try {
          autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
            types: ['address'],
            componentRestrictions: { country: 'fr' },
            fields: ['formatted_address', 'geometry']
          });
          
          autocompleteRef.current.addListener('place_changed', handlePlaceChanged);
        } catch (error) {
          console.error('Error initializing Google Places Autocomplete:', error);
        }
      }
    }
  }, [handlePlaceChanged]);

  useEffect(() => {
    // Check immediately
    initializeAutocomplete();
    
    // If not loaded, try again every second for up to 10 seconds
    if (!window.google || !window.google.maps || !window.google.maps.places) {
      let attempts = 0;
      const maxAttempts = 10;
      
      const interval = setInterval(() => {
        attempts++;
        initializeAutocomplete();
        
        if (isScriptLoaded || attempts >= maxAttempts) {
          clearInterval(interval);
        }
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [initializeAutocomplete, isScriptLoaded]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // If user types manually, we invalidate the address until they select a suggestion again
    onChange(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // If user hits Enter, we stop the default behavior to allow Google Maps to handle the selection
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="address">{label}</Label>
      <Input
        ref={inputRef}
        id="address"
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={isScriptLoaded ? placeholder : "Loading address search..."}
        required={required}
        className="w-full"
        disabled={!isScriptLoaded}
      />
      <p className="text-xs text-muted-foreground">
        {isScriptLoaded 
          ? "Start typing to see address suggestions from Google Maps"
          : "Google Maps API is loading..."
        }
      </p>
    </div>
  );
};

export default AddressAutocomplete;