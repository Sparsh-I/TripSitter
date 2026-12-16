import NavBar from '../../components/global/NavBar.tsx';
import QuickTrip from "../../components/homepage/QuickTrip.tsx";
import ConnectionsWidget from "../../components/homepage/ConnectionsWidget.tsx";
import UpcomingTripWidget from "../../components/homepage/UpcomingTripWidget.tsx";
import Footer from "../../components/global/Footer.tsx";
import {useEffect, useState} from "react";
import {getProfile} from "../../utils/ProfileUtils.ts";
import { useAuthContext } from '../../context/AuthContext.tsx';

interface LinkItem {
  url: string;
  info: string;
}

export default function HomePage() {
    const [name, setName] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);
    const { session } = useAuthContext();
    const userId = session?.user.id;

    const imageGallery: LinkItem[] = [
        { url: "/assets/images/lake.jpg", info: "Cabin Lake in West Vancouver."},
        // TODO: add a LOT more photos and descriptions
    ];

    const [chosenImage, setChosenImage] = useState(imageGallery[0]);

    useEffect(() => {
        const random = Math.floor(Math.random() * imageGallery.length);
        console.log(random);
        setChosenImage(imageGallery[random]);
    }, []);

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;

        getProfile(userId)
            .then(p => { if (!cancelled && p) setName(p.firstName); })
            .finally(() => { if (!cancelled) setLoading(false); });

        return () => { cancelled = true; };
    }, [userId]);

    return (
        <div className="min-h-screen flex flex-col">
            <NavBar/>
            <main className="flex-1">
                <div className={`w-full h-[85vh] bg-[url('${chosenImage.url}')] bg-cover bg-top box-border
                                flex flex-col items-center justify-start pt-[5em]`}>
                    <h2 className="bg-transparent m-0 text-white">
                        Welcome back{!loading && `, ${name}`}! Planning a trip?
                    </h2>
                    <QuickTrip/>
                    {/* TODO: add a information tooltip to the bottom right of the image to show the info */}
                </div>
                <div className="flex max-md:flex-col max-md:gap-[40px] justify-around px-[2.5em] py-[0.5em] mt-[40px] max-md:mt-[20px]">
                    <ConnectionsWidget/>
                    <UpcomingTripWidget/>
                </div>
            </main>
            <Footer/>
        </div>
    );
}