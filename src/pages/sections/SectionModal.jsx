import { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { translateTrack } from '../../i18n/tracks';
import { formatApiError } from '../../services/api';
import { useFeedback } from '../../context/FeedbackContext';

export default function SectionModal({ isOpen, onClose, section = null, programTypes = [], onSave }) {
  const { t } = useTranslation();
  const { notify } = useFeedback();
  const [formData, setFormData] = useState({
    name: '',
    program_type_id: '',
    order_no: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEdit = !!section;

  useEffect(() => {
    if (section) {
      setFormData({
        name: section.name || '',
        program_type_id: section.program_type_id || '',
        order_no: section.order_no || '',
      });
    } else {
      setFormData({ name: '', program_type_id: '', order_no: '' });
    }
  }, [section, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSave(formData, isEdit ? section.id : null);
      onClose();
    } catch (err) {
      notify(formatApiError(err, 'Failed to save section'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ui-modal-backdrop">
      <div className="ui-modal-panel max-w-md">
        <div className="ui-modal-header">
          <h2 className="ui-modal-title">{isEdit ? 'Edit Section' : 'Add New Section'}</h2>
          <button type="button" onClick={onClose} className="ui-modal-close" aria-label="Close dialog">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="section-name" className="ui-label">Section Name <span className="text-red-500">*</span></label>
            <input
              id="section-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="e.g. Y1, R2, D3"
              className="ui-input-soft"
            />
          </div>

          <div>
            <label htmlFor="section-program-type" className="ui-label">Program Type <span className="text-red-500">*</span></label>
            <select
              id="section-program-type"
              name="program_type_id"
              value={formData.program_type_id}
              onChange={handleChange}
              required
              className="ui-input-soft"
            >
              <option value="">Select Program Type</option>
              {programTypes.map(pt => (
                <option key={pt.id} value={pt.id}>
                  {translateTrack(t, pt.name)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="section-order-no" className="ui-label">Promotion Rank (Order No)</label>
            <input
              id="section-order-no"
              type="number"
              name="order_no"
              value={formData.order_no}
              onChange={handleChange}
              className="ui-input-soft"
            />
            <p className="text-xs text-slate-400 font-medium mt-1">Used to determine order when students are promoted.</p>
          </div>

          <div className="ui-modal-footer -mx-6 -mb-6 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="ui-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="ui-btn-primary flex-1"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? 'Saving...' : isEdit ? 'Update Section' : 'Create Section'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}