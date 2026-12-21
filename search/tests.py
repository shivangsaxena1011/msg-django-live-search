from decimal import Decimal
from io import StringIO

from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse

from .models import Product


class ProductSearchTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for i in range(1, 13):
            Product.objects.create(
                name=f"Wireless Gadget {i:02d}",
                category="Electronics",
                price=Decimal("29.99") + i,
                image_url=f"https://picsum.photos/seed/wireless-{i}/400/300",
            )
        Product.objects.create(
            name="Ceramic Coffee Mug",
            category="Home & Kitchen",
            price=Decimal("16.50"),
            image_url="https://picsum.photos/seed/mug/400/300",
        )

    def test_suggest_rejects_short_query(self):
        res = self.client.get(reverse("search:search_suggest"), {"q": "w"})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["results"], [])

    def test_suggest_returns_top_eight_matches(self):
        res = self.client.get(reverse("search:search_suggest"), {"q": "wireless"})
        self.assertEqual(res.status_code, 200)
        payload = res.json()
        self.assertEqual(len(payload["results"]), 8)
        self.assertTrue(all("Wireless" in item["name"] for item in payload["results"]))

    def test_suggest_empty_when_no_match(self):
        res = self.client.get(reverse("search:search_suggest"), {"q": "zzzzzz"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["results"], [])

    def test_results_page_preserves_query_in_input(self):
        res = self.client.get(reverse("search:product_search"), {"q": "Coffee"})
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, "Ceramic Coffee Mug")
        self.assertContains(res, 'value="Coffee"')

    def test_results_page_shows_validation_error_for_single_char(self):
        res = self.client.get(reverse("search:product_search"), {"q": "a"})
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, "Please enter at least 2 characters to search.")

    def test_suggest_rejects_overlong_query(self):
        res = self.client.get(reverse("search:search_suggest"), {"q": "x" * 101})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["results"], [])

    def test_seed_demo_creates_over_200_products(self):
        out = StringIO()
        call_command("seed_demo", stdout=out)
        self.assertGreaterEqual(Product.objects.count(), 200)
