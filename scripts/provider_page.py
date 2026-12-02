"""Publish the legal, storage and MX evidence from the curated service records."""
import json
from html import escape

def render_providers(stage):
    data = json.loads((stage/'data.json').read_text())
    cards=[]
    for row in data['rows']:
        if 'domicile' not in row:
            continue
        law=row['domicile']
        mx=row['mx']
        answers=''.join(f'<li>{escape(v)}</li>' for v in sorted(mx['answers'],key=lambda v:int(v.split()[0])))
        cards.append(f'''<article><h2>{escape(row["service"])}</h2><dl>
        <dt>Operator and registered office</dt><dd>{escape(row["operator"])} · {escape(law["text"])}<br><small><a href="{escape(law["url"])}">Legal disclosure</a> · checked {law["checked"]}</small></dd>
        <dt>Mailbox storage</dt><dd>{escape(row["location"])}. {escape(row["detail"])}<br><small><a href="{escape(row["url"])}">Provider statement</a> · checked {row["storage_checked"]}</small></dd>
        <dt>Incoming mail for {escape(row["mail"])}</dt><dd><ul>{answers}</ul><small><a href="{escape(mx["url"])}">Public MX response</a> · observed {mx["retrieved"]}</small></dd>
        </dl></article>''')
    if not cards:
        raise ValueError('Expected at least one provider with dated evidence')
    content='<div class="providers">'+''.join(cards)+'</div><p>An MX record tells senders which server to contact first. The hostname can belong to a filtering service. For mailbox storage, read the provider’s product-specific disclosure. A list of possible storage countries does not identify a particular account’s location.</p><p><a href="../?first=proton-mail&amp;second=tuta-mail">Open these providers in the service comparison</a> · <a href="../data.json">Download the dated evidence</a></p>'
    page=stage/'providers/index.html'
    page.write_text(page.read_text().replace('@@CONTENT@@',content))
