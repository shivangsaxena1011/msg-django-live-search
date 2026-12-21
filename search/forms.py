from django import forms


class ProductSearchForm(forms.Form):
    q = forms.CharField(
        required=False,
        max_length=100,
        strip=True,
        widget=forms.TextInput(
            attrs={
                "id": "search-input",
                "class": "search-input",
                "placeholder": "Search products, e.g. wireless mouse, desk lamp...",
                "autocomplete": "off",
                "aria-label": "Search products",
                "aria-autocomplete": "list",
                "aria-controls": "search-suggestions",
                "aria-expanded": "false",
            }
        ),
    )

    def clean_q(self):
        val = self.cleaned_data.get("q", "").strip()
        if val and len(val) < 2:
            raise forms.ValidationError("Please enter at least 2 characters to search.")
        return val


class SuggestQueryForm(forms.Form):
    q = forms.CharField(
        required=True,
        min_length=2,
        max_length=100,
        strip=True,
    )
