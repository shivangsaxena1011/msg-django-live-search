from django.contrib import messages
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_GET

from .forms import ProductSearchForm, SuggestQueryForm
from .models import Product


@require_GET
def product_search(request):
    form = ProductSearchForm(request.GET if "q" in request.GET else None)
    query = ""
    products = Product.objects.all()[:24]

    if "q" in request.GET:
        if form.is_valid():
            query = form.cleaned_data["q"]
            if query:
                products = Product.objects.filter(name__icontains=query)
                total = products.count()
                if total:
                    messages.success(request, f'Showing {total} result(s) for "{query}".')
                else:
                    messages.info(request, f'No products found for "{query}".')
            else:
                messages.info(request, "Showing featured products.")
        else:
            products = Product.objects.none()
            for err_list in form.errors.values():
                for err in err_list:
                    messages.error(request, err)

    return render(
        request,
        "search/search.html",
        {
            "form": form,
            "query": query,
            "products": products,
            "catalog_total": Product.objects.count(),
        },
    )


@require_GET
def search_suggest(request):
    form = SuggestQueryForm(request.GET)
    if not form.is_valid():
        return JsonResponse({"results": [], "errors": form.errors}, status=400)

    q = form.cleaned_data["q"]
    items = Product.objects.filter(name__icontains=q).order_by("name")[:8]
    results = [
        {
            "id": p.id,
            "name": p.name,
            "category": p.category,
            "price": str(p.price),
            "image_url": p.image_url,
        }
        for p in items
    ]
    return JsonResponse({"results": results})
