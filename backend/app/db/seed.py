from decimal import Decimal
from pathlib import Path
import httpx
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR, settings
from app.core.security import hash_password
from app.db.database import SessionLocal
from app.db.models import Category, Product, User

MEDIA_COVERS_DIR = BACKEND_DIR / "media" / "book_covers"

CATEGORIES_DATA = [
    {
        "name": "Novels & Fiction",
        "slug": "novels-fiction",
        "description": "Contemporary literary fiction, unforgettable characters, and modern storytelling.",
    },
    {
        "name": "Mystery & Thriller",
        "slug": "mystery-thriller",
        "description": "Gripping whodunits, psychological suspense, and page-turning detective stories.",
    },
    {
        "name": "Sci-Fi & Fantasy",
        "slug": "sci-fi-fantasy",
        "description": "Expansive worlds, futuristic epics, and imaginative speculative fiction.",
    },
    {
        "name": "Self-Help & Growth",
        "slug": "self-help-growth",
        "description": "Practical guides on habits, focus, mindset, and personal development.",
    },
    {
        "name": "Classic Literature",
        "slug": "classic-literature",
        "description": "Timeless masterpieces that have shaped world literature across generations.",
    },
    {
        "name": "Biographies & History",
        "slug": "biographies-history",
        "description": "Compelling true stories of remarkable lives and pivotal moments in history.",
    },
    {
        "name": "Business & Strategy",
        "slug": "business-strategy",
        "description": "Essential reads on entrepreneurship, leadership, finance, and lasting organizations.",
    },
]


def _cover(isbn: str) -> str:
    return f"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg"


def _ensure_local_cover(isbn: str) -> str:
    """Download book cover from Open Library into backend/media/book_covers/{isbn}.jpg."""
    MEDIA_COVERS_DIR.mkdir(parents=True, exist_ok=True)
    target = MEDIA_COVERS_DIR / f"{isbn}.jpg"
    if target.exists() and target.stat().st_size > 1000:
        return f"/media/book_covers/{isbn}.jpg"

    url = f"https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg?default=false"
    try:
        with httpx.Client(timeout=10.0, follow_redirects=True) as client:
            resp = client.get(url)
            if resp.status_code == 200 and len(resp.content) > 1000:
                target.write_bytes(resp.content)
                return f"/media/book_covers/{isbn}.jpg"
    except httpx.HTTPError:
        pass
    return _cover(isbn)


PRODUCTS_DATA = [
    # 1. Novels & Fiction (5)
    {
        "title": "The Kite Runner",
        "author_or_brand": "Khaled Hosseini",
        "category_slug": "novels-fiction",
        "price": Decimal("16.99"),
        "stock": 18,
        "isbn": "9781594631931",
        "publisher": "Riverhead Books",
        "publication_year": 2003,
        "pages": 371,
        "description": "A deeply moving story of friendship, betrayal, and redemption set against the backdrop of a changing Afghanistan.",
    },
    {
        "title": "A Man Called Ove",
        "author_or_brand": "Fredrik Backman",
        "category_slug": "novels-fiction",
        "price": Decimal("15.50"),
        "stock": 14,
        "isbn": "9781476738024",
        "publisher": "Atria Books",
        "publication_year": 2014,
        "pages": 337,
        "description": "A grumpy yet lovable widower finds his solitary routines turned upside down when a boisterous young family moves in next door.",
    },
    {
        "title": "Where the Crawdads Sing",
        "author_or_brand": "Delia Owens",
        "category_slug": "novels-fiction",
        "price": Decimal("17.25"),
        "stock": 22,
        "isbn": "9780735219090",
        "publisher": "G.P. Putnam's Sons",
        "publication_year": 2018,
        "pages": 384,
        "description": "A coming-of-age tale and haunting mystery set in the quiet marshes of North Carolina.",
    },
    {
        "title": "The Midnight Library",
        "author_or_brand": "Matt Haig",
        "category_slug": "novels-fiction",
        "price": Decimal("14.99"),
        "stock": 3,
        "isbn": "9780525559474",
        "publisher": "Viking",
        "publication_year": 2020,
        "pages": 304,
        "description": "Between life and death there is a library where every book offers a chance to try another life you could have lived.",
    },
    {
        "title": "Pachinko",
        "author_or_brand": "Min Jin Lee",
        "category_slug": "novels-fiction",
        "price": Decimal("18.50"),
        "stock": 11,
        "isbn": "9781455563920",
        "publisher": "Grand Central Publishing",
        "publication_year": 2017,
        "pages": 490,
        "description": "A sweeping generational saga following one Korean family's resilience and ambition in twentieth-century Japan.",
    },
    # 2. Mystery & Thriller (5)
    {
        "title": "The Girl with the Dragon Tattoo",
        "author_or_brand": "Stieg Larsson",
        "category_slug": "mystery-thriller",
        "price": Decimal("16.49"),
        "stock": 15,
        "isbn": "9780307454546",
        "publisher": "Vintage Crime",
        "publication_year": 2008,
        "pages": 672,
        "description": "An investigative journalist and a brilliant hacker team up to uncover a decades-old disappearance in Sweden.",
    },
    {
        "title": "Gone Girl",
        "author_or_brand": "Gillian Flynn",
        "category_slug": "mystery-thriller",
        "price": Decimal("15.99"),
        "stock": 19,
        "isbn": "9780307588371",
        "publisher": "Broadway Books",
        "publication_year": 2012,
        "pages": 432,
        "description": "On the morning of his fifth wedding anniversary, Nick Dunne's wife vanishes, and every clue points in unexpected directions.",
    },
    {
        "title": "The Silent Patient",
        "author_or_brand": "Alex Michaelides",
        "category_slug": "mystery-thriller",
        "price": Decimal("14.75"),
        "stock": 25,
        "isbn": "9781250301697",
        "publisher": "Celadon Books",
        "publication_year": 2019,
        "pages": 336,
        "description": "A psychotherapist becomes obsessed with uncovering the motive behind a famous painter's sudden silence.",
    },
    {
        "title": "And Then There Were None",
        "author_or_brand": "Agatha Christie",
        "category_slug": "mystery-thriller",
        "price": Decimal("12.99"),
        "stock": 2,
        "isbn": "9780062073488",
        "publisher": "William Morrow",
        "publication_year": 1939,
        "pages": 272,
        "description": "Ten strangers are invited to an isolated island mansion, where a mysterious host accuses each of a hidden crime.",
    },
    {
        "title": "The Da Vinci Code",
        "author_or_brand": "Dan Brown",
        "category_slug": "mystery-thriller",
        "price": Decimal("15.25"),
        "stock": 16,
        "isbn": "9780307474278",
        "publisher": "Anchor Books",
        "publication_year": 2003,
        "pages": 489,
        "description": "A symbologist is pulled into a high-stakes chase across Europe after a cryptic murder inside the Louvre.",
    },
    # 3. Sci-Fi & Fantasy (5)
    {
        "title": "Dune",
        "author_or_brand": "Frank Herbert",
        "category_slug": "sci-fi-fantasy",
        "price": Decimal("19.99"),
        "stock": 20,
        "isbn": "9780441172719",
        "publisher": "Ace Books",
        "publication_year": 1965,
        "pages": 688,
        "description": "Set on the desert planet Arrakis, Dune tells the epic story of Paul Atreides and the struggle for control of the universe's most valuable resource.",
    },
    {
        "title": "The Hobbit",
        "author_or_brand": "J.R.R. Tolkien",
        "category_slug": "sci-fi-fantasy",
        "price": Decimal("14.99"),
        "stock": 24,
        "isbn": "9780547928227",
        "publisher": "Mariner Books",
        "publication_year": 1937,
        "pages": 300,
        "description": "Bilbo Baggins is swept into a quest to reclaim the lost Dwarf Kingdom of Erebor from the fearsome dragon Smaug.",
    },
    {
        "title": "Project Hail Mary",
        "author_or_brand": "Andy Weir",
        "category_slug": "sci-fi-fantasy",
        "price": Decimal("18.99"),
        "stock": 17,
        "isbn": "9780593135204",
        "publisher": "Ballantine Books",
        "publication_year": 2021,
        "pages": 496,
        "description": "A lone astronaut wakes up millions of miles from Earth with no memory and a mission to save humanity.",
    },
    {
        "title": "The Name of the Wind",
        "author_or_brand": "Patrick Rothfuss",
        "category_slug": "sci-fi-fantasy",
        "price": Decimal("17.50"),
        "stock": 12,
        "isbn": "9780756404741",
        "publisher": "DAW Books",
        "publication_year": 2007,
        "pages": 662,
        "description": "The intimate first-person chronicle of Kvothe, a legendary wizard, musician, and adventurer.",
    },
    {
        "title": "Ender's Game",
        "author_or_brand": "Orson Scott Card",
        "category_slug": "sci-fi-fantasy",
        "price": Decimal("13.99"),
        "stock": 4,
        "isbn": "9780812550702",
        "publisher": "Tor Books",
        "publication_year": 1985,
        "pages": 324,
        "description": "A gifted young strategist is trained in an orbital battle school to defend Earth against an alien threat.",
    },
    # 4. Self-Help & Growth (5)
    {
        "title": "Atomic Habits",
        "author_or_brand": "James Clear",
        "category_slug": "self-help-growth",
        "price": Decimal("21.00"),
        "stock": 30,
        "isbn": "9780735211292",
        "publisher": "Avery",
        "publication_year": 2018,
        "pages": 320,
        "description": "An actionable framework for building good habits, breaking bad ones, and mastering the tiny behaviors that lead to remarkable results.",
    },
    {
        "title": "Deep Work",
        "author_or_brand": "Cal Newport",
        "category_slug": "self-help-growth",
        "price": Decimal("18.00"),
        "stock": 16,
        "isbn": "9781455586691",
        "publisher": "Grand Central Publishing",
        "publication_year": 2016,
        "pages": 304,
        "description": "Rules for focused success in a distracted world, showing how concentrated effort produces rare and valuable work.",
    },
    {
        "title": "The 7 Habits of Highly Effective People",
        "author_or_brand": "Stephen R. Covey",
        "category_slug": "self-help-growth",
        "price": Decimal("19.50"),
        "stock": 14,
        "isbn": "9781982137274",
        "publisher": "Simon & Schuster",
        "publication_year": 1989,
        "pages": 464,
        "description": "A principle-centered approach to solving personal and professional problems with lasting effectiveness.",
    },
    {
        "title": "Mindset: The New Psychology of Success",
        "author_or_brand": "Carol S. Dweck",
        "category_slug": "self-help-growth",
        "price": Decimal("16.50"),
        "stock": 19,
        "isbn": "9780345472328",
        "publisher": "Ballantine Books",
        "publication_year": 2006,
        "pages": 320,
        "description": "Explores how a growth mindset—believing abilities can be developed—transforms learning, work, and resilience.",
    },
    {
        "title": "Thinking, Fast and Slow",
        "author_or_brand": "Daniel Kahneman",
        "category_slug": "self-help-growth",
        "price": Decimal("20.00"),
        "stock": 10,
        "isbn": "9780374533557",
        "publisher": "Farrar, Straus and Giroux",
        "publication_year": 2011,
        "pages": 499,
        "description": "A groundbreaking tour of the two systems that drive the way we think, judge, and make decisions.",
    },
    # 5. Classic Literature (5)
    {
        "title": "Pride and Prejudice",
        "author_or_brand": "Jane Austen",
        "category_slug": "classic-literature",
        "price": Decimal("11.99"),
        "stock": 26,
        "isbn": "9780141439518",
        "publisher": "Penguin Classics",
        "publication_year": 1813,
        "pages": 435,
        "description": "Jane Austen's sparkling comedy of manners following Elizabeth Bennet and Mr. Darcy in Regency England.",
    },
    {
        "title": "1984",
        "author_or_brand": "George Orwell",
        "category_slug": "classic-literature",
        "price": Decimal("12.50"),
        "stock": 28,
        "isbn": "9780451524935",
        "publisher": "Signet Classic",
        "publication_year": 1949,
        "pages": 328,
        "description": "A chilling dystopian vision of surveillance, propaganda, and the struggle for individual truth.",
    },
    {
        "title": "To Kill a Mockingbird",
        "author_or_brand": "Harper Lee",
        "category_slug": "classic-literature",
        "price": Decimal("13.99"),
        "stock": 21,
        "isbn": "9780061120084",
        "publisher": "Harper Perennial",
        "publication_year": 1960,
        "pages": 336,
        "description": "Scout Finch's unforgettable childhood in the American South as her father defends an innocent man.",
    },
    {
        "title": "The Great Gatsby",
        "author_or_brand": "F. Scott Fitzgerald",
        "category_slug": "classic-literature",
        "price": Decimal("11.50"),
        "stock": 23,
        "isbn": "9780743273565",
        "publisher": "Scribner",
        "publication_year": 1925,
        "pages": 180,
        "description": "A glittering and tragic portrait of the Jazz Age, wealth, illusion, and unattainable dreams.",
    },
    {
        "title": "Crime and Punishment",
        "author_or_brand": "Fyodor Dostoevsky",
        "category_slug": "classic-literature",
        "price": Decimal("15.99"),
        "stock": 9,
        "isbn": "9780143058144",
        "publisher": "Penguin Classics",
        "publication_year": 1866,
        "pages": 671,
        "description": "A profound psychological exploration of guilt, conscience, and redemption in nineteenth-century St. Petersburg.",
    },
    # 6. Biographies & History (5)
    {
        "title": "Sapiens: A Brief History of Humankind",
        "author_or_brand": "Yuval Noah Harari",
        "category_slug": "biographies-history",
        "price": Decimal("22.50"),
        "stock": 20,
        "isbn": "9780062316097",
        "publisher": "Harper",
        "publication_year": 2015,
        "pages": 464,
        "description": "A sweeping narrative tracing how Homo sapiens came to dominate the planet through shared stories and cooperation.",
    },
    {
        "title": "Educated",
        "author_or_brand": "Tara Westover",
        "category_slug": "biographies-history",
        "price": Decimal("17.99"),
        "stock": 15,
        "isbn": "9780399590504",
        "publisher": "Random House",
        "publication_year": 2018,
        "pages": 352,
        "description": "A remarkable memoir of a young woman who leaves an isolated upbringing in Idaho to earn a PhD from Cambridge.",
    },
    {
        "title": "Steve Jobs",
        "author_or_brand": "Walter Isaacson",
        "category_slug": "biographies-history",
        "price": Decimal("21.99"),
        "stock": 12,
        "isbn": "9781451648539",
        "publisher": "Simon & Schuster",
        "publication_year": 2011,
        "pages": 656,
        "description": "An incisive biography of Apple's co-founder, exploring his perfectionism, creativity, and impact on technology.",
    },
    {
        "title": "Becoming",
        "author_or_brand": "Michelle Obama",
        "category_slug": "biographies-history",
        "price": Decimal("19.99"),
        "stock": 18,
        "isbn": "9781524763138",
        "publisher": "Crown",
        "publication_year": 2018,
        "pages": 448,
        "description": "An intimate memoir chronicling the experiences that shaped the former First Lady of the United States.",
    },
    {
        "title": "The Diary of a Young Girl",
        "author_or_brand": "Anne Frank",
        "category_slug": "biographies-history",
        "price": Decimal("12.99"),
        "stock": 3,
        "isbn": "9780553296983",
        "publisher": "Bantam",
        "publication_year": 1947,
        "pages": 304,
        "description": "Anne Frank's enduring wartime diary, written while hiding in Amsterdam during World War II.",
    },
    # 7. Business & Strategy (6)
    {
        "title": "Zero to One",
        "author_or_brand": "Peter Thiel",
        "category_slug": "business-strategy",
        "price": Decimal("21.50"),
        "stock": 18,
        "isbn": "9780804139298",
        "publisher": "Crown Business",
        "publication_year": 2014,
        "pages": 224,
        "description": "Notes on startups, innovation, and how to build companies that create genuinely new value.",
    },
    {
        "title": "The Lean Startup",
        "author_or_brand": "Eric Ries",
        "category_slug": "business-strategy",
        "price": Decimal("20.00"),
        "stock": 22,
        "isbn": "9780307887894",
        "publisher": "Crown Currency",
        "publication_year": 2011,
        "pages": 336,
        "description": "How modern entrepreneurs use continuous innovation and validated learning to build successful businesses.",
    },
    {
        "title": "Good to Great",
        "author_or_brand": "Jim Collins",
        "category_slug": "business-strategy",
        "price": Decimal("23.99"),
        "stock": 14,
        "isbn": "9780066620992",
        "publisher": "HarperBusiness",
        "publication_year": 2001,
        "pages": 320,
        "description": "Why some companies make the leap to enduring excellence while others stay merely good.",
    },
    {
        "title": "The Psychology of Money",
        "author_or_brand": "Morgan Housel",
        "category_slug": "business-strategy",
        "price": Decimal("19.99"),
        "stock": 27,
        "isbn": "9780857197689",
        "publisher": "Harriman House",
        "publication_year": 2020,
        "pages": 256,
        "description": "Timeless lessons on wealth, greed, and happiness—showing that financial success is shaped by behavior.",
    },
    {
        "title": "Start with Why",
        "author_or_brand": "Simon Sinek",
        "category_slug": "business-strategy",
        "price": Decimal("18.50"),
        "stock": 15,
        "isbn": "9781591846444",
        "publisher": "Portfolio",
        "publication_year": 2009,
        "pages": 256,
        "description": "How great leaders inspire everyone to take action by beginning with a clear sense of purpose.",
    },
    {
        "title": "Shoe Dog",
        "author_or_brand": "Phil Knight",
        "category_slug": "business-strategy",
        "price": Decimal("20.99"),
        "stock": 4,
        "isbn": "9781501135910",
        "publisher": "Scribner",
        "publication_year": 2016,
        "pages": 400,
        "description": "Nike founder Phil Knight's candid memoir of risk, resilience, and building one of the world's most iconic brands.",
    },
]


def seed_database(db: Session, download_covers: bool = False) -> dict[str, int]:
    """Idempotently seed initial admin, optional demo customer, 7 categories, and 36 books."""
    created_counts = {"users": 0, "categories": 0, "products": 0}

    # 1. Initial Admin from environment
    admin_email = settings.ADMIN_EMAIL.strip().lower()
    existing_admin = db.scalar(select(User).where(func.lower(User.email) == admin_email))
    if existing_admin is None:
        db.add(
            User(
                full_name="Store Administrator",
                email=admin_email,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role="admin",
            )
        )
        created_counts["users"] += 1

    # 2. Optional Demo Customer (development only)
    if (
        settings.ENVIRONMENT.lower() == "development"
        and settings.SEED_DEMO_CUSTOMER
        and settings.DEMO_CUSTOMER_PASSWORD
    ):
        demo_email = settings.DEMO_CUSTOMER_EMAIL.strip().lower()
        existing_demo = db.scalar(select(User).where(func.lower(User.email) == demo_email))
        if existing_demo is None:
            db.add(
                User(
                    full_name="Demo Reader",
                    email=demo_email,
                    password_hash=hash_password(settings.DEMO_CUSTOMER_PASSWORD),
                    role="customer",
                )
            )
            created_counts["users"] += 1

    # 3. Categories
    slug_to_category: dict[str, Category] = {}
    for cat_data in CATEGORIES_DATA:
        existing_cat = db.scalar(select(Category).where(Category.slug == cat_data["slug"]))
        if existing_cat is None:
            cat = Category(**cat_data)
            db.add(cat)
            db.flush()
            slug_to_category[cat.slug] = cat
            created_counts["categories"] += 1
        else:
            slug_to_category[existing_cat.slug] = existing_cat

    # 4. Products (matched by ISBN so existing edits are never overwritten)
    for item in PRODUCTS_DATA:
        existing_prod = db.scalar(select(Product).where(Product.isbn == item["isbn"]))
        if existing_prod is None:
            cat = slug_to_category[item["category_slug"]]
            image_url = (
                _ensure_local_cover(item["isbn"])
                if download_covers
                else _cover(item["isbn"])
            )
            db.add(
                Product(
                    title=item["title"],
                    author_or_brand=item["author_or_brand"],
                    description=item["description"],
                    price=item["price"],
                    stock=item["stock"],
                    image_url=image_url,
                    category_id=cat.id,
                    isbn=item["isbn"],
                    publisher=item["publisher"],
                    publication_year=item["publication_year"],
                    pages=item["pages"],
                )
            )
            created_counts["products"] += 1

    db.commit()
    return created_counts


def main() -> None:
    db = SessionLocal()
    try:
        counts = seed_database(db, download_covers=True)
        print(
            f"Seed complete — created {counts['users']} user(s), "
            f"{counts['categories']} category(ies), {counts['products']} product(s)."
        )
    finally:
        db.close()


if __name__ == "__main__":
    main()
