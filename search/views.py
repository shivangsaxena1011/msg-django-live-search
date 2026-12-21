from django.contrib import messages
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_GET

from .forms import ProductSearchForm, SuggestQueryForm
from .models import Product


@require_GET
def product_search(request):
    submitted = "q" in request.GET
    form = ProductSearchForm(request.GET if submitted else None)
    query = ""
    is_filtered = False
    products = Product.objects.all()[:24]

    if submitted:
        if not form.is_valid():
            products = Product.objects.none()
            for errs in form.errors.values():
                for msg in errs:
                    messages.error(request, msg)
        else:
            query = form.cleaned_data["q"]
            if query:
                is_filtered = True
                products = Product.objects.filter(name__icontains=query)
                count = products.count()
                if count:
                    label = "product" if count == 1 else "products"
                    messages.success(request, f'Found {count} {label} matching "{query}".')
                else:
                    messages.info(request, f'No products matched "{query}".')
            else:
                messages.info(request, "Showing featured catalog items. Type to search.")

    return render(
        request,
        "search/search.html",
        {
            "form": form,
            "query": query,
            "products": products,
            "is_filtered": is_filtered,
            "catalog_total": Product.objects.count(),
        },
    )


@require_GET
def search_suggest(request):
    form = SuggestQueryForm(request.GET)
    if not form.is_valid():
        return JsonResponse({"query": "", "results": [], "errors": form.errors}, status=400)

    q = form.cleaned_data["q"]
    rows = Product.objects.filter(name__icontains=q).order_by("name")[:8]

    data = [
        {
            "id": p.id,
            "name": p.name,
            "category": p.category,
            "price": f"{p.price:.2f}",
            "image_url": p.image_url,
        }
        for p in rows
    ]
    return JsonResponse({"query": q, "results": data})
