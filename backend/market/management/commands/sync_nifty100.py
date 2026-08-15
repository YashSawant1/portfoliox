import csv
import io

import requests

from django.core.management.base import BaseCommand
from django.db import transaction

from market.models import Stock


NIFTY_100_URL = (
    "https://www.niftyindices.com/"
    "IndexConstituent/"
    "ind_nifty100list.csv"
)


class Command(BaseCommand):
    help = (
        "Synchronize PortfolioX stock universe "
        "with NIFTY 100 constituents."
    )

    @transaction.atomic
    def handle(self, *args, **options):

        self.stdout.write(
            "Downloading NIFTY 100 constituents..."
        )

        headers = {
            "User-Agent": (
                "Mozilla/5.0 "
                "(Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 "
                "(KHTML, like Gecko) "
                "Chrome/120.0 Safari/537.36"
            ),
            "Accept": (
                "text/csv,text/plain,"
                "application/octet-stream,*/*"
            ),
        }

        try:
            response = requests.get(
                NIFTY_100_URL,
                headers=headers,
                timeout=30,
            )

            response.raise_for_status()

        except requests.RequestException as exc:

            self.stderr.write(
                self.style.ERROR(
                    f"Download failed: {exc}"
                )
            )

            return

        text = response.content.decode(
            "utf-8-sig"
        )

        reader = csv.DictReader(
            io.StringIO(text)
        )

        symbols = set()

        created_count = 0
        updated_count = 0

        for raw_row in reader:

            row = {
                str(key).strip():
                (
                    value.strip()
                    if isinstance(value, str)
                    else value
                )
                for key, value
                in raw_row.items()
            }

            symbol = (
                row.get("Symbol")
                or row.get("SYMBOL")
                or ""
            ).strip()

            company_name = (
                row.get("Company Name")
                or row.get("COMPANY NAME")
                or symbol
            ).strip()

            industry = (
                row.get("Industry")
                or row.get("INDUSTRY")
                or ""
            ).strip()

            if not symbol:
                continue

            symbols.add(symbol)

            stock, created = (
                Stock.objects.update_or_create(
                    symbol=symbol,
                    defaults={
                        "name": company_name,
                        "exchange": "NSE",
                        "sector": industry,
                        "is_active": True,
                    },
                )
            )

            if created:
                created_count += 1
            else:
                updated_count += 1

        if not symbols:

            self.stderr.write(
                self.style.ERROR(
                    "No NIFTY 100 symbols were found. "
                    "No stocks were modified."
                )
            )

            return

        # ---------------------------------
        # IMPORTANT:
        # Do NOT delete other NSE stocks.
        # Just hide them from investors.
        # ---------------------------------

        deactivated_count = (
            Stock.objects
            .filter(
                exchange="NSE",
                is_active=True,
            )
            .exclude(
                symbol__in=symbols
            )
            .update(
                is_active=False
            )
        )

        self.stdout.write("")

        self.stdout.write(
            self.style.SUCCESS(
                "NIFTY 100 synchronization complete."
            )
        )

        self.stdout.write(
            f"NIFTY 100 symbols: {len(symbols)}"
        )

        self.stdout.write(
            f"Created: {created_count}"
        )

        self.stdout.write(
            f"Updated: {updated_count}"
        )

        self.stdout.write(
            f"Other NSE stocks deactivated: "
            f"{deactivated_count}"
        )