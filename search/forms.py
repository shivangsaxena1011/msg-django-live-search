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
                "placeholder": "Search products...",
                "autocomplete": "off",
            }
        ),
    )

    def clean_q(self):
        q = self.cleaned_data.get("q", "").strip()
        if q and len(q) < 2:
            raise forms.ValidationError("Type at least 2 characters to search.")
        return q


class SuggestQueryForm(forms.Form):
    q = forms.CharField(required=True, min_length=2, max_length=100, strip=True)
