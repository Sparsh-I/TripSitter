export interface Trip {
    id: string;
    ownerId: string;
    title: string;
    lat: number;
    lng: number;
    locationLabel: string;
    startDate: Date;
    endDate: Date;
    notes?: string;
    photo?: string;
    archived: boolean;
    isMultiLeg: boolean;
}

export interface LegFile {
    id: string;
    path: string;
    url: string;
    name?: string;
}

export interface TripLeg {
    tripId: string;
    legId: string;
    legTitle: string;
    lat: number;
    lng: number;
    locationLabel: string;
    startDate: Date;
    endDate: Date;
    links?: string[];
    documents?: LegFile[];
    photos?: LegFile[];
    notes?: string;
}

export interface TripMember {
    tripId: string;
    userId: string;
    status: "pending" | "accepted";
    invitedBy: string;
}

export interface TripInvite {
    tripId: string;
    title: string;
    invitedAt: string;
    inviter: { id: string; username: string; firstName: string | null; lastName: string | null } | null;
}