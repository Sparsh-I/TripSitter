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
  credits?: React.ReactNode;
}

export default function HomePage() {
    const [name, setName] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);
    const { session } = useAuthContext();
    const userId = session?.user.id;

    const imageGallery: LinkItem[] = [
        { 
            url: "/assets/images/homepage_rotation/lake.jpg", 
            info: "Cabin Lake, West Vancouver, BC. Photo by me."
        },
        { 
            url: "/assets/images/homepage_rotation/foggy_hillside.jpg", 
            info: "Sausalito Boardwalk, California. Photo by me."
        },
        { 
            url: "/assets/images/homepage_rotation/italian_cliff.jpg", 
            info: "Vernazza, Italy. Photo by ", 
            credits: (
                <a 
                    href="https://unsplash.com/@andersjilden"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-blue-100"
                >
                    Anders Jildén
                </a>
            )
        },
        { 
            url: "/assets/images/homepage_rotation/uk_train.jpg", 
            info: "Glenfinnan Viaduct, United Kingdom. Photo by ", 
            credits: (
                <a 
                    href="https://unsplash.com/@jack_anstey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-blue-100"
                >
                    Jack Anstey
                </a>
            )
        },
        { 
            url: "/assets/images/homepage_rotation/romania_peak.jpg", 
            info: "Ciucaș Peak, Romania. Photo by ", 
            credits: (
                <a 
                    href="https://unsplash.com/@urban_vintage"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-blue-100"
                >
                    Urban Vintage
                </a>
            )
        },
        // TODO: add a LOT more photos and description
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
                <div className="relative overflow-hidden">
                    <div className="w-full h-[95vh] bg-cover bg-position-[center_45%] box-border"
                        style={{ backgroundImage: `url(${chosenImage.url})`}}>
                    </div>
                    <div className="absolute inset-0 bg-black/20"></div>
                    <div className="absolute inset-0 flex flex-col items-center justify-start pt-[15em]">
                        <h2 className="bg-transparent m-0 text-white">
                            Welcome back{!loading && `, ${name}`}! Planning a trip?
                        </h2>
                        <QuickTrip/>
                        {/* TODO: add a information tooltip to the bottom right of the image to show the info */}
                    </div>
                    <div className="absolute bottom-10 right-10">
                        <div className="group relative inline-flex items-center">
                            <button
                                type="button"
                                aria-describedby="info-tooltip-1"
                                className="inline-flex h-fit w-fit items-center justify-center rounded-full border border-slate-300
                                           text-sm font-semibold text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500
                                           bg-black/60 text-white"
                            >
                                <span className="mr-4">ⓘ</span> You like what you see?
                            </button>

                            <div
                                id="info-tooltip-1"
                                role="tooltip"
                                className="invisible absolute bottom-full left-1/2 z-20 mb-2 w-60 -translate-x-1/2 
                                           rounded-lg bg-slate-900 px-3 py-2 text-xs leading-relaxed text-white opacity-0 shadow-lg 
                                           transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible 
                                           group-focus-within:opacity-100"
                            >
                                {chosenImage.info}
                                {chosenImage.credits}
                                <span
                                className="absolute left-1/2 top-full h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-slate-900"
                                aria-hidden="true"
                                ></span>
                            </div>
                        </div>
                    </div>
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