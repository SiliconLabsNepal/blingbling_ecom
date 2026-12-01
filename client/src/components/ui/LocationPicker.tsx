import { useState, useCallback, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import usePlacesAutocomplete, { getGeocode, getLatLng } from 'use-places-autocomplete';
import { Input } from './Input';
import { Button } from './Button';
import { Search, Loader2 } from 'lucide-react';

const containerStyle = {
    width: '100%',
    height: '100%'
};

// Default to Kathmandu
const defaultCenter = {
    lat: 27.7172,
    lng: 85.3240
};

// Define libraries as a static constant to prevent re-renders
const libraries: ("places")[] = ["places"];

interface Location {
    lat: number;
    lng: number;
}

export interface AddressDetails {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    fullAddress?: string;
}

interface LocationPickerProps {
    initialLocation?: Location;
    onLocationSelect: (location: Location, addressDetails?: AddressDetails) => void;
}

// Search Component
const MapSearch = ({ panTo, setPreviewMarker }: { panTo: (loc: Location) => void, setPreviewMarker: (loc: Location) => void }) => {
    const {
        ready,
        value,
        suggestions: { status, data },
        setValue,
        clearSuggestions,
    } = usePlacesAutocomplete({
        requestOptions: {
            // Component restrictions can be added here, e.g. { country: "np" }
        },
        debounce: 300,
    });

    const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        setValue(e.target.value);
    };

    const handleSelect = async (address: string) => {
        setValue(address, false);
        clearSuggestions();

        try {
            const results = await getGeocode({ address });
            const { lat, lng } = await getLatLng(results[0]);
            const location = { lat, lng };

            panTo(location);
            setPreviewMarker(location);
        } catch (error) {
            console.error("Error: ", error);
        }
    };

    return (
        <div className="relative">
            <div className="flex gap-2 mb-2">
                <Input
                    value={value}
                    onChange={handleInput}
                    disabled={!ready}
                    placeholder="Search location (e.g., Eiffel Tower)"
                    className="w-full"
                />
                <Button variant="outline" type="button" disabled={!ready}>
                    <Search className="h-4 w-4" />
                </Button>
            </div>
            {status === "OK" && (
                <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto mt-1 left-0">
                    {data.map(({ place_id, description }) => (
                        <li
                            key={place_id}
                            onClick={() => handleSelect(description)}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                        >
                            {description}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export function LocationPicker({ initialLocation, onLocationSelect }: LocationPickerProps) {
    const { isLoaded } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
        libraries,
    });

    const [map, setMap] = useState<google.maps.Map | null>(null);
    const [selectedPosition, setSelectedPosition] = useState<Location | null>(initialLocation || null);
    const [previewPosition, setPreviewPosition] = useState<Location | null>(null);

    // Initial GPS Location
    useEffect(() => {
        // Only try GPS if no initial location is provided
        if (!initialLocation && navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    const gpsLoc = { lat: latitude, lng: longitude };

                    // If map is loaded, pan to it
                    if (map) {
                        map.panTo(gpsLoc);
                    }
                },
                (error) => {
                    console.log("Geolocation permission denied or failed:", error);
                }
            );
        }
    }, [initialLocation, map]);

    const onLoad = useCallback(function callback(map: google.maps.Map) {
        setMap(map);
    }, []);

    const onUnmount = useCallback(function callback(_map: google.maps.Map) {
        setMap(null);
    }, []);

    const panTo = useCallback(({ lat, lng }: Location) => {
        if (map) {
            map.panTo({ lat, lng });
            map.setZoom(15);
        }
    }, [map]);

    const reverseGeocode = async (lat: number, lng: number) => {
        try {
            const results = await getGeocode({ location: { lat, lng } });
            if (results[0]) {
                const addressComponents = results[0].address_components;
                const getComponent = (type: string) => addressComponents.find(c => c.types.includes(type))?.long_name || "";

                const addressDetails: AddressDetails = {
                    street: `${getComponent("street_number")} ${getComponent("route")}`.trim(),
                    city: getComponent("locality") || getComponent("administrative_area_level_2"),
                    state: getComponent("administrative_area_level_1"),
                    zipCode: getComponent("postal_code"),
                    country: getComponent("country"),
                    fullAddress: results[0].formatted_address
                };

                // Fallback for street if empty (Common in some regions)
                if (!addressDetails.street) {
                    const fallbackStreet = getComponent("premise") || getComponent("sublocality_level_1") || getComponent("sublocality") || getComponent("neighborhood");
                    if (fallbackStreet) {
                        addressDetails.street = fallbackStreet;
                    } else {
                        // If specifically no street component, use the first part of the formatted address
                        addressDetails.street = results[0].formatted_address.split(',')[0];
                    }
                }
                return addressDetails;
            }
        } catch (error) {
            console.error("Geocoding error:", error);
        }
        return undefined;
    };

    const handleMapClick = async (e: google.maps.MapMouseEvent) => {
        if (e.latLng) {
            const lat = e.latLng.lat();
            const lng = e.latLng.lng();
            const loc = { lat, lng };

            setSelectedPosition(loc);
            setPreviewPosition(null); // Clear preview when standard selection happens

            const details = await reverseGeocode(lat, lng);
            onLocationSelect(loc, details);
        }
    };

    const handlePreviewClick = async () => {
        if (previewPosition) {
            setSelectedPosition(previewPosition);
            setPreviewPosition(null);

            const details = await reverseGeocode(previewPosition.lat, previewPosition.lng);
            onLocationSelect(previewPosition, details);
        }
    };

    if (!isLoaded) {
        return <div className="h-[300px] w-full bg-gray-100 flex items-center justify-center rounded-lg border border-gray-200">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>;
    }

    return (
        <div className="space-y-2">
            <MapSearch panTo={panTo} setPreviewMarker={setPreviewPosition} />

            <div className="h-[300px] w-full rounded-lg overflow-hidden border border-gray-300 relative">
                <GoogleMap
                    mapContainerStyle={containerStyle}
                    center={initialLocation || defaultCenter}
                    zoom={13}
                    onLoad={onLoad}
                    onUnmount={onUnmount}
                    onClick={handleMapClick}
                    options={{
                        mapTypeControl: false,
                        streetViewControl: false,
                        fullscreenControl: false,
                    }}
                >
                    {/* Confirmed Selection Marker */}
                    {selectedPosition && (
                        <Marker
                            position={selectedPosition}
                            animation={google.maps.Animation.DROP}
                        />
                    )}

                    {/* Search Preview Marker - Distinct visual style (e.g. opacity) */}
                    {previewPosition && (
                        <Marker
                            position={previewPosition}
                            opacity={0.7}
                            title="Click to select this location"
                            onClick={handlePreviewClick}
                        />
                    )}
                </GoogleMap>
                {!selectedPosition && !previewPosition && (
                    <div className="absolute top-2 right-2 bg-white p-2 rounded shadow text-xs text-gray-500">
                        Tap map to set location
                    </div>
                )}
            </div>
        </div>
    );
}
