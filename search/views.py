from django.contrib import messages
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_GET

from .forms import ProductSearchForm, SuggestQueryForm
from .models import Product


@require_GET
def product_search(request):
    has_query_param = "q" in request.GET
    form = ProductSearchForm(request.GET if has_query_param else None)
    query = ""
    is_filtered = False

    if has_query_param:
        if form.is_valid():
            query = form.cleaned_data["q"]
            if query:
                is_filtered = True
                products = list(Product.objects.filter(name__icontains=query))
                total_count = len(products)
                if total_count:
                    messages.success(
                        request,
                        f'Found {total_count} product{"s" if total_count != 1 else ""} matching "{query}".',
                    )
                else:
                    messages.info(request, f'No products matched "{query}".')
            else:
                products = list(Product.objects.all()[:24])
                messages.info(request, "Showing featured catalog items. Type to search.")
        else:
            products = list(Product.objects.all()[:24])
            for error_list in form.errors.values():
                for err in error_list:
                    messages.error(request, err)
    else:
        products = list(Product.objects.all()[:24])

    context = {
        "form": form,
        "query": query,
        "products": products,
        "is_filtered": is_filtered,
        "catalog_total": Product.objects.count(),
    }
    return render(request, "search/search.html", context)


@require_GET
def search_suggest(request):
    form = SuggestQueryForm(request.GET)
    if not form.is_valid():
        return JsonResponse(
            {"query": "", "results": [], "errors": form.errors},
            status=400,
        )

    query = form.cleaned_data["q"]
    matches = Product.objects.filter(name__icontains=query).order_by("name")[:8]

    results = [
        {
            "id": item.id,
            "name": item.name,
            "category": item.category,
            "price": f"{item.price:.2f}",
            "image_url": item.image_url,
        }
        for item in matches
    ]
    return JsonResponse({"query": query, "results": results})
