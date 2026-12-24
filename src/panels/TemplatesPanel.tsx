import { TemplateGallery } from '@/components/TemplateGallery';
import { placeTemplate } from '@/editor/templates';
import { notifyError } from '@/platform/notify';

export function TemplatesPanel() {
  return (
    <div className="h-full overflow-y-auto p-4">
      <TemplateGallery
        className="columns-2 gap-3"
        onPick={(t) => void placeTemplate(t, 'replace').catch(notifyError)}
        onAddPage={(t) => void placeTemplate(t, 'after').catch(notifyError)}
      />
    </div>
  );
}
