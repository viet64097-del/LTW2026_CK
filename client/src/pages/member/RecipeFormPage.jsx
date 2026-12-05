import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { recipeApi } from '../../api/recipeApi';
import { DIFFICULTIES, resolveMediaURL } from '../../utils/recipeData';
import { validateImageFile } from '../../utils/validateImage';

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800';
const EMPTY_INGREDIENT = { name: '', quantity: '', unit: 'gram' };
const EMPTY_STEP = { instruction: '', timerMinutes: 0, imageUrl: '' };
const STANDARD_UNITS = [
    'gram',
    'kg',
    'ml',
    'lít',
    'thìa cà phê',
    'thìa canh',
    'quả',
    'củ',
    'nhánh',
    'gói',
    'miếng'
];

function isValidImageURL(value) {
    if (!value || value.startsWith('/uploads/')) return true;
    try {
        const { protocol } = new URL(value);
        return protocol === 'http:' || protocol === 'https:';
    } catch {
        return false;
    }
}

export default function RecipeFormPage() {
    const { id } = useParams();
    return <RecipeForm key={id || 'new'} id={id} />;
}

function RecipeForm({ id }) {
    const navigate = useNavigate();
    const isEditMode = Boolean(id);
    const fileInput = useRef(null);
    const nextRowId = useRef(2);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [categories, setCategories] = useState([]);
    const [cookTime, setCookTime] = useState(30);
    const [servings, setServings] = useState(2);
    const [difficulty, setDifficulty] = useState(DIFFICULTIES[0]);
    const [thumbnail, setThumbnail] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [previewURL, setPreviewURL] = useState('');

    const [ingredients, setIngredients] = useState([
        { rowId: 0, ...EMPTY_INGREDIENT }
    ]);

    const [steps, setSteps] = useState([
        { rowId: 1, ...EMPTY_STEP }
    ]);

    const [error, setError] = useState('');
    const [imageError, setImageError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) {
            setImageFile(null);
            setImageError('');
            return;
        }

        const check = validateImageFile(file);
        if (!check.valid) {
            setImageError(check.message);
            setImageFile(null);
            e.target.value = '';
            return;
        }

        setImageError('');
        setImageFile(file);
    };

    const handleImageURLChange = (e) => {
        setThumbnail(e.target.value);
        setImageFile(null);
        setImageError('');
        if (fileInput.current) fileInput.current.value = '';
    };

    useEffect(() => {
        if (!imageFile) {
            setPreviewURL('');
            return;
        }
        const url = URL.createObjectURL(imageFile);
        setPreviewURL(url);
        return () => URL.revokeObjectURL(url);
    }, [imageFile]);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function loadForm() {
            try {
                const [{ data: categoryList }, result] = await Promise.all([
                    adminApi.getCategories(signal),
                    id ? recipeApi.getMineById(id, signal) : null
                ]);
                if (signal.aborted) return;

                setCategories(categoryList);
                setCategoryId(categoryList[0]?._id || '');
                if (result) {
                    const { data: existing } = result;
                    const existingCategoryId = existing.categoryId?._id ?? existing.categoryId;
                    setTitle(existing.title);
                    setDescription(existing.description || '');
                    setCategoryId(categoryList.find((category) => category._id === existingCategoryId)?._id || '');
                    setCookTime(existing.cookingTime);
                    setServings(existing.servings);
                    setDifficulty(existing.difficulty);
                    setThumbnail(existing.imageUrl || '');
                    if (existing.ingredient?.length) {
                        setIngredients(existing.ingredient.map((item) => ({
                            rowId: nextRowId.current++,
                            name: item.name,
                            quantity: item.amount,
                            unit: item.unit
                        })));
                    }
                    if (existing.steps?.length) {
                        setSteps(existing.steps.map((step) => ({
                            rowId: nextRowId.current++,
                            instruction: step.name,
                            timerMinutes: step.amount,
                            imageUrl: step.imageUrl || ''
                        })));
                    }
                }
            } catch (err) {
                if (!signal.aborted) {
                    setLoadError(err.response?.data?.message || 'Chưa thể tải thông tin công thức.');
                }
            } finally {
                if (!signal.aborted) setIsLoading(false);
            }
        }

        loadForm();
        return () => controller.abort();
    }, [id]);

    const handleAddIngredient = () => {
        const row = { rowId: nextRowId.current++, ...EMPTY_INGREDIENT };
        setIngredients((prev) => [...prev, row]);
    };

    const handleRemoveIngredient = (rowId) => {
        setIngredients((prev) => prev.length > 1 ? prev.filter((item) => item.rowId !== rowId) : prev);
    };

    const handleIngredientChange = (rowId, field, value) => {
        setIngredients((prev) =>
            prev.map((item) => (item.rowId === rowId ? { ...item, [field]: value } : item))
        );
    };

    const handleAddStep = () => {
        const row = { rowId: nextRowId.current++, ...EMPTY_STEP };
        setSteps((prev) => [...prev, row]);
    };

    const handleRemoveStep = (rowId) => {
        setSteps((prev) => prev.length > 1 ? prev.filter((step) => step.rowId !== rowId) : prev);
    };

    const handleStepChange = (rowId, field, value) => {
        setSteps((prev) =>
            prev.map((step) => (step.rowId === rowId ? { ...step, [field]: value } : step))
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSaving) return;
        setError('');

        if (!title.trim()) {
            setError('Vui lòng nhập tên món ăn.');
            return;
        }
        if (!description.trim() || !categoryId) {
            setError('Vui lòng nhập mô tả và chọn loại món.');
            return;
        }

        const validIngredients = ingredients.filter(
            (i) => i.name.trim() !== '' && Number(i.quantity) > 0
        );
        if (validIngredients.length === 0) {
            setError('Vui lòng nhập ít nhất 1 nguyên liệu hợp lệ (tên và số lượng > 0).');
            return;
        }

        const validSteps = steps.filter((s) => s.instruction.trim() !== '');
        if (validSteps.length === 0) {
            setError('Vui lòng nhập ít nhất 1 bước thực hiện.');
            return;
        }

        if (imageError) return;
        if ((!imageFile && !isValidImageURL(thumbnail.trim())) ||
            validSteps.some((step) => !isValidImageURL(step.imageUrl.trim()))) {
            setError('Vui lòng nhập địa chỉ ảnh HTTP hoặc HTTPS hợp lệ.');
            return;
        }

        setIsSaving(true);
        try {
            let imageUrl = thumbnail.trim() || DEFAULT_COVER;
            if (imageFile) {
                const uploaded = await recipeApi.uploadImage(imageFile);
                imageUrl = uploaded.imageUrl;
                setThumbnail(imageUrl);
                setImageFile(null);
                if (fileInput.current) fileInput.current.value = '';
            }

            const payload = {
                title: title.trim(),
                description: description.trim(),
                categoryId,
                cookingTime: Number(cookTime),
                servings: Number(servings),
                difficulty,
                imageUrl,
                ingredient: validIngredients.map((item) => ({
                    name: item.name.trim().toLowerCase().normalize('NFC'),
                    amount: Number(item.quantity),
                    unit: item.unit
                })),
                steps: validSteps.map((step) => ({
                    name: step.instruction.trim(),
                    amount: Number(step.timerMinutes) || 0,
                    imageUrl: step.imageUrl.trim()
                }))
            };

            if (isEditMode) await recipeApi.update(id, payload);
            else await recipeApi.create(payload);

            const recipeNotice = isEditMode
                ? 'Đã cập nhật công thức.'
                : 'Đã gửi công thức. Bài viết đang chờ quản trị viên duyệt.';
            navigate('/my-recipes', { state: { recipeNotice } });
        } catch (err) {
            setError(err.response?.data?.message || 'Chưa thể lưu công thức. Vui lòng thử lại.');
        } finally {
            setIsSaving(false);
        }
    };

    const coverURL = thumbnail.trim();
    const previewImage = previewURL || (coverURL && isValidImageURL(coverURL) && resolveMediaURL(coverURL));

    return (
        <div style={styles.container}>
            <div style={styles.headerRow}>
                <h1 style={styles.pageTitle}>
                    {isEditMode ? '✎ Chỉnh Sửa Công Thức' : '🍳 Đăng Công Thức Mới'}
                </h1>
                <button type="button" onClick={() => navigate(-1)} style={styles.cancelBtn}>
                    ← Quay lại
                </button>
            </div>

            {isLoading && <p role="status">Đang tải thông tin công thức…</p>}
            {(loadError || error) && <div role="alert" style={styles.errorBox}>{loadError || error}</div>}
            {!isLoading && !loadError && !categories.length && (
                <p role="alert" style={styles.errorBox}>Chưa có loại món. Quản trị viên cần tạo loại món trước.</p>
            )}

            {!isLoading && !loadError && <form onSubmit={handleSubmit} style={styles.form}>
                <section style={styles.card}>
                    <h2 style={styles.sectionTitle}>1. Thông tin chung</h2>

                    <div style={styles.fieldGroup}>
                        <label htmlFor="recipe-title" style={styles.label}>Tên món ăn *</label>
                        <input
                            id="recipe-title"
                            type="text"
                            placeholder="Ví dụ: Thịt kho tàu trứng cút"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            style={styles.input}
                        />
                    </div>

                    <div style={styles.fieldGroup}>
                        <label htmlFor="recipe-description" style={styles.label}>Mô tả món ăn *</label>
                        <textarea
                            id="recipe-description"
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            style={{ ...styles.input, fontFamily: 'inherit' }}
                        />
                    </div>

                    <div style={styles.grid4}>
                        <div style={styles.fieldGroup}>
                            <label htmlFor="recipe-category" style={styles.label}>Loại món</label>
                            <select
                                id="recipe-category"
                                value={categoryId}
                                onChange={(e) => setCategoryId(e.target.value)}
                                style={styles.input}
                            >
                                {!categories.some((category) => category._id === categoryId) && (
                                    <option value="">Chọn loại món</option>
                                )}
                                {categories.map((cat) => (
                                    <option key={cat._id} value={cat._id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={styles.fieldGroup}>
                            <label htmlFor="recipe-difficulty" style={styles.label}>Độ khó</label>
                            <select
                                id="recipe-difficulty"
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                                style={styles.input}
                            >
                                {DIFFICULTIES.map((diff) => (
                                    <option key={diff} value={diff}>
                                        {diff}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={styles.fieldGroup}>
                            <label htmlFor="recipe-time" style={styles.label}>Thời gian nấu (phút)</label>
                            <input
                                id="recipe-time"
                                type="number"
                                min="1"
                                required
                                value={cookTime}
                                onChange={(e) => setCookTime(e.target.value)}
                                style={styles.input}
                            />
                        </div>

                        <div style={styles.fieldGroup}>
                            <label htmlFor="recipe-servings" style={styles.label}>Khẩu phần (người)</label>
                            <input
                                id="recipe-servings"
                                type="number"
                                min="1"
                                max="20"
                                required
                                value={servings}
                                onChange={(e) => setServings(e.target.value)}
                                style={styles.input}
                            />
                        </div>
                    </div>

                    <div style={styles.fieldGroup}>
                        <label htmlFor="recipe-cover-url" style={styles.label}>Link ảnh bìa món ăn (URL)</label>
                        <input
                            id="recipe-cover-url"
                            type="text"
                            inputMode="url"
                            placeholder="https://..."
                            value={thumbnail}
                            onChange={handleImageURLChange}
                            disabled={isSaving}
                            style={styles.input}
                        />
                    </div>
                    <div style={styles.fieldGroup}>
                        <label htmlFor="recipe-cover-file" style={styles.label}>Hoặc tải ảnh từ máy tính (JPG, PNG, WEBP, tối đa 2 MB)</label>
                        <input
                            id="recipe-cover-file"
                            ref={fileInput}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageUpload}
                            disabled={isSaving}
                            style={styles.input}
                        />
                        {imageError && (
                            <span role="alert" style={{ color: '#dc2626', fontSize: '13px', marginTop: '4px' }}>
                                ⚠️ {imageError}
                            </span>
                        )}
                        {previewImage && (
                            <img
                                src={previewImage}
                                alt="Xem trước ảnh bìa"
                                style={{ width: '220px', height: '140px', objectFit: 'cover', borderRadius: '10px', marginTop: '8px', border: '1px solid #e5e7eb' }}
                            />
                        )}
                    </div>
                </section>

                <section style={styles.card}>
                    <div style={styles.sectionHeader}>
                        <h2 style={styles.sectionTitle}>2. Nguyên liệu ({ingredients.length})</h2>
                        <button type="button" onClick={handleAddIngredient} style={styles.addRowBtn}>
                            + Thêm nguyên liệu
                        </button>
                    </div>

                    <div style={styles.dynamicList}>
                        {ingredients.map((ing, index) => (
                            <div key={ing.rowId} style={styles.ingRow}>
                                <div style={styles.ingNameField}>
                                    <label htmlFor={`ingredient-name-${ing.rowId}`} style={styles.smallLabel}>Tên nguyên liệu</label>
                                    <input
                                        id={`ingredient-name-${ing.rowId}`}
                                        type="text"
                                        placeholder="Ví dụ: thịt bò"
                                        value={ing.name}
                                        onChange={(e) => handleIngredientChange(ing.rowId, 'name', e.target.value)}
                                        style={styles.input}
                                    />
                                </div>
                                <div style={styles.ingAmountField}>
                                    <label htmlFor={`ingredient-amount-${ing.rowId}`} style={styles.smallLabel}>Số lượng</label>
                                    <input
                                        id={`ingredient-amount-${ing.rowId}`}
                                        type="number"
                                        step="any"
                                        min="0"
                                        value={ing.quantity}
                                        onChange={(e) => handleIngredientChange(ing.rowId, 'quantity', e.target.value)}
                                        style={styles.input}
                                    />
                                </div>
                                <div style={styles.ingAmountField}>
                                    <label htmlFor={`ingredient-unit-${ing.rowId}`} style={styles.smallLabel}>Đơn vị</label>
                                    <select
                                        id={`ingredient-unit-${ing.rowId}`}
                                        value={ing.unit}
                                        onChange={(e) => handleIngredientChange(ing.rowId, 'unit', e.target.value)}
                                        style={styles.input}
                                    >
                                        {!STANDARD_UNITS.includes(ing.unit) && <option value={ing.unit}>{ing.unit}</option>}
                                        {STANDARD_UNITS.map((unit) => (
                                            <option key={unit} value={unit}>
                                                {unit}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveIngredient(ing.rowId)}
                                    disabled={ingredients.length <= 1}
                                    style={{
                                        ...styles.removeBtn,
                                        opacity: ingredients.length <= 1 ? 0.4 : 1
                                    }}
                                    aria-label={`Xóa nguyên liệu ${index + 1}`}
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                    </div>
                </section>

                <section style={styles.card}>
                    <div style={styles.sectionHeader}>
                        <h2 style={styles.sectionTitle}>3. Các bước thực hiện ({steps.length})</h2>
                        <button type="button" onClick={handleAddStep} style={styles.addRowBtn}>
                            + Thêm bước làm
                        </button>
                    </div>

                    <div style={styles.dynamicList}>
                        {steps.map((step, index) => (
                            <div key={step.rowId} style={styles.stepBox}>
                                <div style={styles.stepTop}>
                                    <strong style={{ color: '#ea580c' }}>Bước {index + 1}</strong>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveStep(step.rowId)}
                                        disabled={steps.length <= 1}
                                        style={{
                                            ...styles.removeBtn,
                                            opacity: steps.length <= 1 ? 0.4 : 1
                                        }}
                                    >
                                        Xóa bước
                                    </button>
                                </div>

                                <label htmlFor={`step-instruction-${step.rowId}`} style={styles.smallLabel}>Cách thực hiện</label>
                                <textarea
                                    id={`step-instruction-${step.rowId}`}
                                    rows={3}
                                    placeholder="Mô tả chi tiết cách làm ở bước này..."
                                    value={step.instruction}
                                    onChange={(e) => handleStepChange(step.rowId, 'instruction', e.target.value)}
                                    style={{ ...styles.input, width: '100%', fontFamily: 'inherit', marginBottom: '10px' }}
                                />

                                <div style={styles.stepMetaRow}>
                                    <div style={{ flex: 1 }}>
                                        <label htmlFor={`step-timer-${step.rowId}`} style={styles.smallLabel}>
                                            Hẹn giờ cho bước này (phút, nhập 0 nếu không cần)
                                        </label>
                                        <input
                                            id={`step-timer-${step.rowId}`}
                                            type="number"
                                            min="0"
                                            value={step.timerMinutes}
                                            onChange={(e) => handleStepChange(step.rowId, 'timerMinutes', e.target.value)}
                                            style={styles.input}
                                        />
                                    </div>
                                    <div style={{ flex: 2 }}>
                                        <label htmlFor={`step-image-${step.rowId}`} style={styles.smallLabel}>Link ảnh minh họa bước (tùy chọn)</label>
                                        <input
                                            id={`step-image-${step.rowId}`}
                                            type="text"
                                            inputMode="url"
                                            placeholder="https://..."
                                            value={step.imageUrl}
                                            onChange={(e) => handleStepChange(step.rowId, 'imageUrl', e.target.value)}
                                            style={styles.input}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <div style={styles.submitRow}>
                    <button type="submit" disabled={isSaving || !categories.length} style={styles.submitBtn}>
                        {isSaving ? 'Đang lưu…' : isEditMode ? '💾 Lưu thay đổi' : '🚀 Đăng công thức'}
                    </button>
                </div>
            </form>}
        </div>
    );
}

const styles = {
    container: { maxWidth: '900px', margin: '28px auto', padding: '0 20px' },
    headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
    pageTitle: { margin: 0, fontSize: '26px', color: '#111827' },
    cancelBtn: { padding: '8px 14px', borderRadius: '8px', border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer', fontWeight: 600 },
    errorBox: { padding: '12px 16px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '18px', fontWeight: 500 },
    form: { display: 'flex', flexDirection: 'column', gap: '22px' },
    card: { backgroundColor: '#ffffff', padding: '22px', borderRadius: '14px', border: '1px solid #e5e7eb' },
    sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
    sectionTitle: { margin: '0 0 16px 0', fontSize: '18px', color: '#111827' },
    fieldGroup: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' },
    label: { fontSize: '14px', fontWeight: 600, color: '#374151' },
    smallLabel: { display: 'block', fontSize: '12px', color: '#6b7280', marginBottom: '4px' },
    input: { padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', boxSizing: 'border-box', width: '100%' },
    grid4: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' },
    dynamicList: { display: 'flex', flexDirection: 'column', gap: '12px' },
    ingRow: { display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' },
    ingNameField: { flex: '2 1 160px', minWidth: 0 },
    ingAmountField: { flex: '1 1 100px', minWidth: 0 },
    addRowBtn: { padding: '7px 14px', backgroundColor: '#fff7ed', color: '#ea580c', border: '1px solid #fdba74', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
    removeBtn: { padding: '8px 12px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
    stepBox: { padding: '16px', backgroundColor: '#f9fafb', borderRadius: '10px', border: '1px solid #e5e7eb' },
    stepTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
    stepMetaRow: { display: 'flex', gap: '12px', flexWrap: 'wrap' },
    submitRow: { display: 'flex', justifyContent: 'flex-end' },
    submitBtn: { padding: '12px 28px', backgroundColor: '#ea580c', color: '#ffffff', border: 'none', borderRadius: '10px', fontSize: '16px', fontWeight: 700, cursor: 'pointer' }
};
