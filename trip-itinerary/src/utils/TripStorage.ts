import type { Trip, TripInvite, TripLeg, TripMember } from '../types/Trip.ts';
import {supabase} from "./SupabaseClient";

// TRIP INFORMATION

function fromTripRow(row: any): Trip {
    return {
        id: row.id,
        ownerId: row.owner_id,
        title: row.title,
        lat: row.lat,
        lng: row.lng,
        locationLabel: row.location_label,
        startDate: row.start_date,
        endDate: row.end_date,
        notes: row.notes ?? undefined,
        photo: row.photo ?? undefined,
        archived: row.archived,
        isMultiLeg: row.is_multi_leg,
    }
}

export async function getTrips(): Promise<Trip[]> {
    const {data, error} = await supabase.from('trips').select('*');
    if (error) throw error;
    return data.map(fromTripRow);
}

export async function getTripById(id: string): Promise<Trip | null> {
    const {data, error} = await supabase
        .from('trips')
        .select('*')
        .eq('id', id)
        .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return fromTripRow(data);
}

export async function addTrip(trip: Omit<Trip, 'id' | 'ownerId' | 'archived' | 'isMultiLeg'>): Promise<void> {
    const {data : {user}} = await supabase.auth.getUser();
    if (!user) throw new Error("Not logged in!");

    const { error } = await supabase
        .from('trips')
        .insert({
            owner_id: user.id,
            title: trip.title,
            lat: trip.lat,
            lng: trip.lng,
            location_label: trip.locationLabel,
            start_date: trip.startDate,
            end_date: trip.endDate,
            notes: trip.notes ?? undefined,
            photo: trip.photo ?? undefined,
            archived: false,
            is_multi_leg: false,
        });
    if (error) throw error;
}

export async function updateTrip(trip: Trip): Promise<void> {
    const { error } = await supabase
        .from('trips')
        .update({
            title: trip.title,
            lat: trip.lat,
            lng: trip.lng,
            location_label: trip.locationLabel,
            start_date: trip.startDate,
            end_date: trip.endDate,
            notes: trip.notes ?? undefined,
            photo: trip.photo ?? undefined,
            archived: trip.archived,
            is_multi_leg: trip.isMultiLeg,
        })
        .eq('id', trip.id);
    if (error) throw error;
}

export async function deleteTrip(trip: Trip): Promise<void> {
    const { error } = await supabase.from('trips').delete().eq('id', trip.id);
    if (error) throw error;
}

export async function archiveTrip(trip: Trip): Promise<void> {
    const { error } = await supabase
        .from('trips')
        .update({ archived: true })
        .eq('id', trip.id);
    if (error) throw error;
}

export async function unarchiveTrip(trip: Trip): Promise<void> {
    const { error } = await supabase
        .from('trips')
        .update({ archived: false })
        .eq('id', trip.id);
    if (error) throw error;
}

export function inviterLabel(inviter: TripInvite["inviter"]): string {
    if (!inviter) return "Unknown user";
    const full = [inviter.firstName, inviter.lastName].filter(Boolean).join(" ");
    return full ? `${full} (@${inviter.username})` : `@${inviter.username}`;
}


// TRIP MEMBERS

export async function getTripMembers(tripId: string): Promise<TripMember[]> {
    const { data, error } = await supabase
        .from("trip_members")
        .select("*")
        .eq("trip_id", tripId);
    
    if (error) throw error;

    return data.map(r => ({ tripId: r.trip_id, userId: r.user_id, status: r.status, invitedBy: r.invited_by ?? null }));
}

export async function inviteTripMember(tripId: string, userId: string): Promise<void> {
    const { error } = await supabase
        .from("trip_members")
        .insert({ trip_id: tripId, user_id: userId, status: "pending" });

    if (error) throw new Error(error.code === "23505" ? "Already invited" : error.message);
}

export async function acceptTripInvite(tripId: string): Promise<void> {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) throw new Error("Not logged in");

    const { error } = await supabase
        .from("trip_members")
        .update({ status: "accepted" })
        .eq("trip_id", tripId).eq("user_id", user.id);

    if (error) throw error;
}

export async function removeTripMember(tripId: string, userId: string): Promise<void> {
    const { error } = await supabase
        .from("trip_members")
        .delete()
        .eq("trip_id", tripId)
        .eq("user_id", userId);

    if (error) throw error;
}

export async function getTripInvites(): Promise<TripInvite[]> {
    const { data, error } = await supabase.rpc("get_trip_invites");
    if (error) throw error;
    return data.map((r: any) => ({
        tripId: r.trip_id,
        title: r.title,
        invitedAt: r.invited_at,
        inviter: r.inviter_id
            ? {
                id: r.inviter_id,
                username: r.inviter_username,
                firstName: r.inviter_first_name,
                lastName: r.inviter_last_name,
            }
            : null,
    }));
}


// TRIP LEGS

function fromLegRow(row: any): TripLeg {
    return {
        legId: row.leg_id,
        tripId: row.trip_id,
        legTitle: row.leg_title ?? undefined,
        locationLabel: row.location_label,
        lat: row.lat,
        lng: row.lng,
        startDate: new Date(row.start_date),
        endDate: new Date(row.end_date),
        links: row.links ?? [],
        notes: row.notes ?? undefined,
    };
}

function toLegRow(leg: Omit<TripLeg, 'legId'>) {
    return {
        trip_id: leg.tripId,
        leg_title: leg.legTitle ?? null,
        location_label: leg.locationLabel,
        lat: leg.lat,
        lng: leg.lng,
        start_date: leg.startDate,
        end_date: leg.endDate,
        links: leg.links ?? [],
        notes: leg.notes ?? null,
    };
}

export async function getTripLegs(tripId: string): Promise<TripLeg[]> {
    const { data, error } = await supabase
        .from('trip_legs')
        .select('*')
        .eq('trip_id', tripId)
        .order('start_date').order('end_date').order('created_at');
    if (error) throw error;
    return data.map(fromLegRow);
}

export async function getLegsForTrips(tripIds: string[]): Promise<TripLeg[]> {
    if (tripIds.length === 0) return [];
    const { data, error } = await supabase
        .from('trip_legs')
        .select('*')
        .in('trip_id', tripIds)
        .order('start_date');
    if (error) throw error;
    return data.map(fromLegRow);
}

export async function addTripLeg(leg: Omit<TripLeg, 'legId'>): Promise<TripLeg> {
    const { data, error } = await supabase
        .from('trip_legs')
        .insert(toLegRow(leg))
        .select()
        .single();
    if (error) throw error;
    return fromLegRow(data);
}

export async function updateTripLeg(leg: TripLeg): Promise<void> {
    const { error } = await supabase
        .from('trip_legs')
        .update(toLegRow(leg))
        .eq('leg_id', leg.legId);
    if (error) throw error;
}

export async function deleteTripLeg(legId: string): Promise<void> {
    const { error } = await supabase.from('trip_legs').delete().eq('leg_id', legId);
    if (error) throw error;
}

export async function uploadPhoto(file: File, path: string): Promise<string> {
    const { error } = await supabase.storage.from('gallery').upload(path, file);
    if (error) throw error;

    const { data: urlData } = supabase.storage.from('gallery').getPublicUrl(path);
    return urlData.publicUrl;
}


// TRIP PHOTOS

const BUCKET = "trip-photos";

export interface LegPhoto { id: string, path: string; url: string; }

export async function uploadLegPhoto(tripId: string, legId: string, file: File) {
    if (file.size > 10 * 1024 * 1024) throw new Error("Photos must be under 10MB.");

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${tripId}/${crypto.randomUUID()}.${ext}`;

    const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type });
    if (upErr) throw upErr;

    const { error } = await supabase
        .from("trip_photos")
        .insert({ trip_id: tripId, leg_id: legId, path });
    if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw error;
    }
}

export async function getPhotosByLeg(tripId: string): Promise<Record<string, LegPhoto[]>> {
    const { data: rows, error } = await supabase
        .from("trip_photos")
        .select("id, leg_id, path")
        .eq("trip_id", tripId)
        .order("created_at");
    if (error) throw error;
    if (rows.length === 0) return {};

    const { data: signed, error: signErr } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(rows.map(r => r.path), 3600);
    if (signErr) throw signErr;

    const byLeg: Record<string, LegPhoto[]> = {};
    rows.forEach((r, i) => {
        const url = signed[i]?.signedUrl;
        if (!url || !r.leg_id) return;
        (byLeg[r.leg_id] ??= []).push({ id: r.id, path: r.path, url });
    });

    return byLeg;
}

export async function getTripLegsWithPhotos(tripId: string): Promise<TripLeg[]> {
    const [legs, photos] = await Promise.all([getTripLegs(tripId), getPhotosByLeg(tripId)]);
    return legs.map(l => ({ ...l, photos: photos[l.legId] ?? [] }));
}

export async function deleteLegPhoto(photo: { id: string; path: string }) {
    await supabase.storage.from(BUCKET).remove([photo.path]);
    const { error } = await supabase.from("trip_photos").delete().eq("id", photo.id);
    if (error) throw error;
}