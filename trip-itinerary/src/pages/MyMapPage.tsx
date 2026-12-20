import NavBar from '../components/global/NavBar.tsx';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {getLegsForTrips, getTripById, getTrips} from "../utils/TripStorage.ts";
import type { Map as LeafletMap } from "leaflet";
import L from "leaflet";
import React, {useEffect, useMemo, useRef, useState} from "react";
import Footer from "../components/global/Footer.tsx";
import {currentItems, futureItems, pastItems} from "../utils/TripDateUtils.ts";
import type {Trip} from "../types/Trip.ts";
import type { TripLeg } from '../types/Trip.ts';

import currentPin from "/assets/my_map/current-pin.svg";
import upcomingPin from "/assets/my_map/upcoming-pin.svg";
import pastPin from "/assets/my_map/past-pin.svg";

import archivedCurrentPin from "/assets/my_map/archived-current-pin.svg";
import archivedUpcomingPin from "/assets/my_map/archived-upcoming-pin.svg";
import archivedPastPin from "/assets/my_map/archived-past-pin.svg";

const iconOptions = {
    iconSize: [80, 80] as [number, number],
    iconAnchor: [40, 60] as [number, number],
    popupAnchor: [0, -40] as [number, number],
};

type Category = "current" | "upcoming" | "past";

const ICONS: Record<"active" | "archived", Record<Category, L.Icon>> = {
    active: {
        current: L.icon({...iconOptions, iconUrl: currentPin}),
        upcoming: L.icon({...iconOptions, iconUrl: upcomingPin}),
        past: L.icon({...iconOptions, iconUrl: pastPin}),
    },
    archived: {
        current: L.icon({...iconOptions, iconUrl: archivedCurrentPin}),
        upcoming: L.icon({...iconOptions, iconUrl: archivedUpcomingPin}),
        past: L.icon({...iconOptions, iconUrl: archivedPastPin}),
    }
};

type FilterType = "all" | "current" | "upcoming" | "past";

export default function MyMapPage() {
    const mapRef = useRef<LeafletMap | null>(null);
    const [allTrips, setAllTrips] = useState<Trip[]>([]);
    const [allTripLegs, setAllTripLegs] = useState<TripLeg[]>([]);
    const [filter, setFilter] = useState<FilterType>("all");
    const [, setLoading] = useState(true);
    const [showArchived, setShowArchived] = useState(false);

    // use this for when supabase storage is being used
    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const trips = await getTrips();
                const legs = await getLegsForTrips(trips.map(t => t.id));
                if (cancelled) return;
                setAllTrips(trips);
                setAllTripLegs(legs);
            } catch (err) {
                console.error("Failed to load trips or legs: ", err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        
        return () => { cancelled = true; };
    }, []);

    const legLabels = useMemo(() => {
        const tripById = new Map(allTrips.map(t => [t.id, t]));
        
        const byTrip = new Map<string, TripLeg[]>();
        for (const leg of allTripLegs)
            byTrip.set(leg.tripId, [...(byTrip.get(leg.tripId) ?? []), leg]);

        const labels = new Map<string, string>();
        for (const [tripId, legs] of byTrip) {
            const title = tripById.get(tripId)?.title ?? "Untitled Trip";
            const sorted = [...legs].sort((a, b) =>
                a.startDate.getTime() - b.startDate.getTime() ||
                a.endDate.getTime() - b.endDate.getTime() ||
                a.legId.localeCompare(b.legId)
            );

            sorted.forEach((leg, i) => {
                labels.set(leg.legId, sorted.length > 1 ? `${title} (Leg ${i + 1})` : title);
            });
        }

        return labels;
    }, [allTrips, allTripLegs]);

    const archivedTripIds = useMemo(
        () => new Set(allTrips.filter(t => t.archived).map(t => t.id)),
        [allTrips]
    );

    const isArchived = (leg: TripLeg) => archivedTripIds.has(leg.tripId);

    const visibleLegs = showArchived ? allTripLegs : allTripLegs.filter(l => !isArchived(l));

    function getTripLegCategory(leg: TripLeg): Exclude<FilterType, "all"> {
        const now = new Date();
        if (now >= new Date(leg.startDate) && now <= new Date(leg.endDate)) return "current";
        if (new Date(leg.startDate) > now) return "upcoming";
        return "past";
    }

    const places =
        filter === "current" ? currentItems(visibleLegs)
        : filter === "upcoming" ? futureItems(visibleLegs)
        : filter === "past" ? pastItems(visibleLegs)
        : visibleLegs;

    function handleMarkerClick(lat: number, lng: number) {
        mapRef.current?.flyTo([lat, lng], 10, {
            duration: 1,
        })
    }

    function handleFilterChange(e: React.ChangeEvent<HTMLInputElement>) {
        setFilter(e.target.value as FilterType);
    }

    const FILTER_COLOURS: Record<FilterType, string> = {
        all: "before:border-(--primary-colour) checked:before:bg-(--primary-colour)",
        current: "before:border-(--green-pin) checked:before:bg-(--green-pin)",
        upcoming: "before:border-(--red-pin) checked:before:bg-(--red-pin)",
        past: "before:border-(--blue-pin) checked:before:bg-(--blue-pin)",
    };

    interface FilterButtonProps {
        text: string;
        selected: FilterType;
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    }

    function FilterButton({ text, selected, onChange }: FilterButtonProps) {
        const type = text.toLowerCase() as FilterType;
        const id = `map-filter-${type}`;

        return (
            <div className="flex justify-around items-center gap-2">
                <input
                    type="radio" 
                    name="map-filter" 
                    id={id}
                    value={type} 
                    onChange={onChange} 
                    checked={selected == type} 
                    className={`appearance-none size-5 rounded-full border-2 cursor-pointer ${FILTER_COLOURS[type]}`}
                />
                <label htmlFor={`map-filter-${type}`} className="cursor-pointer">{text}</label>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col">
            <NavBar/>
            <main className="flex-1 p-10">
                <div className="flex flex-col align-center max-md:flex-col-reverse gap-4">
                    <div className="inline-flex justify-center gap-10 w-[1/2] max-md:flex-col-reverse w-full">
                        {places && (
                            <p>Number of trips: {places.length}</p>
                        )}
                        <div className="flex justify-around gap-3">
                            <FilterButton text="All" selected={filter} onChange={handleFilterChange} />
                            <FilterButton text="Current" selected={filter} onChange={handleFilterChange} />
                            <FilterButton text="Upcoming" selected={filter} onChange={handleFilterChange} />
                            <FilterButton text="Past" selected={filter} onChange={handleFilterChange} />
                        </div>
                    </div>
                    <div className="flex flex-row px-[15%] items-start">
                        <MapContainer
                            ref={mapRef}
                            center={[20, 0] as [number, number]}
                            zoom={2}
                            minZoom={2}
                            className="mx-auto h-[750px] w-full max-md:h-[800px]"
                            maxBounds={[[-90, -360], [90, 360]]}
                            maxBoundsViscosity={1.0}
                            worldCopyJump={true}
                        >
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" noWrap={false}/>
                                {places.map((place) => {
                                    const icon = ICONS[isArchived(place) ? "archived" : "active"][getTripLegCategory(place)];
                                    const label = legLabels.get(place.legId) ?? place.locationLabel;
                                    return (
                                        <Marker
                                            key={place.legId}
                                            title={label}
                                            position={[place.lat, place.lng]}
                                            icon={icon}
                                            eventHandlers={{click: () => handleMarkerClick(place.lat, place.lng)}}
                                        >
                                            <Popup>{label}</Popup>
                                        </Marker>
                                    )
                                })};
                        </MapContainer>

                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="map-show-archived"
                                checked={showArchived}
                                onChange={e => setShowArchived(e.target.checked)}
                                className="size-5 cursor-pointer accent-(--yellow-pin)"
                            />
                            <label htmlFor="map-show-archived" className="cursor-pointer">Archived</label>
                        </div>
                    </div>
                </div>
            </main>
            <Footer/>
        </div>
    );
}