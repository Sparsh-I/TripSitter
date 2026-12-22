export default function Footer() {
    return (
        <div className="mt-[30px] p-[30px] bg-(--black-alt)">
            <p className="!text-(--white)">© {new Date().getFullYear()} TripSitter </p>
        </div>
    );
}