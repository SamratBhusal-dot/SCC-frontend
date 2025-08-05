// Define your deployed backend URL here
const backendUrl = 'https://scc-backend-ev2n.onrender.com';
// REMOVE ALL FIREBASE CLIENT-SIDE CONFIGURATION AND INITIALIZATION:
// const firebaseConfig = { ... };
// if (!firebase.apps.length) { firebase.initializeApp(firebaseConfig); } else { firebase.app(); }
// const auth = firebase.auth();
// const storage = firebase.storage();
// const dbClient = firebase.firestore();

document.addEventListener("DOMContentLoaded", () => {
    const listingsContainer = document.getElementById('listingsContainer');
    const createListingBtn = document.getElementById('createListingBtn');
    const searchBar = document.getElementById('searchBar');
    const searchButton = document.getElementById('searchButton');
    const categoryFilter = document.getElementById('categoryFilter');
    const minPrice = document.getElementById('minPrice');
    const maxPrice = document.getElementById('maxPrice');
    const applyFiltersBtn = document.getElementById('applyFiltersBtn');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');

    // Logic for create-listing.html
    const createListingForm = document.getElementById('createListingForm');
    const postListingButton = document.getElementById('postListingButton');
    const cancelBtn = document.getElementById('cancelBtn');
    const listingImageInput = document.getElementById('listingImage');
    const imagePreview = document.getElementById('imagePreview');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const uploadStatus = document.getElementById('uploadStatus');

    if (listingsContainer) { // Logic for marketplace.html
        async function fetchListings(filters = {}) {
            listingsContainer.innerHTML = '<p class="loading-message">Loading listings...</p>';
            let queryString = '';
            const params = new URLSearchParams();

            if (filters.search) {
                params.append('search', filters.search);
            }
            if (filters.category) {
                params.append('category', filters.category);
            }
            if (filters.minPrice) {
                params.append('minPrice', filters.minPrice);
            }
            if (filters.maxPrice) {
                params.append('maxPrice', filters.maxPrice);
            }

            if (params.toString()) {
                queryString = `?${params.toString()}`;
            }

            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    alert('You must be logged in to view listings.');
                    window.location.href = 'index.html';
                    return;
                }

                const response = await fetch(`${BACKEND_URL}/api/listings${queryString}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    }
                });

                const data = await response.json();

                if (response.ok) {
                    displayListings(data.listings);
                } else {
                    listingsContainer.innerHTML = `<p class="error-message">Failed to load listings: ${data.error || 'Unknown error'}</p>`;
                }
            } catch (error) {
                console.error('Error fetching listings:', error);
                listingsContainer.innerHTML = '<p class="error-message">Network error. Could not load listings.</p>';
            }
        }

        function displayListings(listings) {
            listingsContainer.innerHTML = '';
            if (listings.length === 0) {
                listingsContainer.innerHTML = '<p class="no-listings">No listings found matching your criteria.</p>';
                return;
            }

            listings.forEach(listing => {
                const listingCard = document.createElement('div');
                listingCard.className = 'listing-card';
                const imageUrl = listing.imageUrl || 'https://placehold.co/300x200/cccccc/333333?text=No+Image';
                listingCard.innerHTML = `
                    <img src="${imageUrl}" alt="${listing.title}" class="listing-image" onerror="this.onerror=null;this.src='https://placehold.co/300x200/cccccc/333333?text=Image+Load+Error';" />
                    <h3>${listing.title}</h3>
                    <p><strong>Category:</strong> ${listing.category}</p>
                    <p>${listing.description}</p>
                    <p class="price"><strong>Price:</strong> $${parseFloat(listing.price).toFixed(2)}</p>
                    <p class="seller-info">Posted by: ${listing.sellerUsername || 'Unknown'}</p>
                    <p class="status">Status: ${listing.status}</p>
                    <button class="button-secondary contact-seller-btn" data-seller-id="${listing.sellerId}">Contact Seller</button>
                `;
                listingsContainer.appendChild(listingCard);
            });
        }

        createListingBtn.addEventListener('click', () => {
            window.location.href = 'create-listing.html';
        });

        searchButton.addEventListener('click', () => {
            const filters = { search: searchBar.value };
            fetchListings(filters);
        });

        applyFiltersBtn.addEventListener('click', () => {
            const filters = {
                category: categoryFilter.value,
                minPrice: minPrice.value,
                maxPrice: maxPrice.value
            };
            fetchListings(filters);
        });

        resetFiltersBtn.addEventListener('click', () => {
            searchBar.value = '';
            categoryFilter.value = '';
            minPrice.value = '';
            maxPrice.value = '';
            fetchListings({}); // Fetch all listings
        });

        // Initial load of listings when marketplace.html loads
        fetchListings();

    } else if (createListingForm) { // Logic for create-listing.html
        listingImageInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    imagePreview.src = e.target.result;
                    imagePreview.style.display = 'block';
                    imagePreviewContainer.style.display = 'flex'; // Ensure container is visible
                };
                reader.readAsDataURL(file);
            } else {
                imagePreview.src = '#';
                imagePreview.style.display = 'none';
                imagePreviewContainer.style.display = 'flex'; // Keep container visible but empty or hide if desired
            }
        });

        createListingForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            postListingButton.disabled = true;
            uploadStatus.textContent = 'Uploading image...';

            const title = document.getElementById('title').value;
            const description = document.getElementById('description').value;
            const price = parseFloat(document.getElementById('price').value);
            const category = document.getElementById('category').value;
            const imageFile = listingImageInput.files[0];

            let imageUrl = '';
            if (imageFile) {
                try {
                    imageUrl = await uploadImage(imageFile); // Call the new uploadImage function
                    uploadStatus.textContent = 'Image uploaded. Creating listing...';
                } catch (error) {
                    uploadStatus.textContent = `Image upload failed: ${error.message || 'Unknown error'}`;
                    alert('Image upload failed. Please try again.');
                    postListingButton.disabled = false;
                    return;
                }
            }

            const token = localStorage.getItem('token');
            if (!token) {
                alert('You must be logged in to create a listing.');
                window.location.href = 'index.html';
                postListingButton.disabled = false;
                return;
            }

            await createNewListing(title, description, price, category, imageUrl, token);
        });

        async function uploadImage(imageFile) {
            const formData = new FormData();
            formData.append('image', imageFile);

            const response = await fetch(`${BACKEND_URL}/api/upload/image`, { // This is your C# backend endpoint for image upload
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}` // Include token if image upload requires auth
                },
                body: formData
            });

            const data = await response.json();
            if (response.ok) {
                return data.imageUrl; // Your C# backend should return the URL of the uploaded image
            } else {
                throw new Error(data.error || 'Failed to upload image');
            }
        }

        async function createNewListing(title, description, price, category, imageUrl, token) {
            try {
                uploadStatus.textContent = 'Creating listing...';
                const response = await fetch(`${BACKEND_URL}/api/listings`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ title, description, price, category, imageUrl }) // Include imageUrl
                });

                const data = await response.json();

                if (response.ok) {
                    alert('Listing created successfully!');
                    window.location.href = 'marketplace.html';
                } else {
                    alert(`Failed to create listing: ${data.error || 'Unknown error'}`);
                    uploadStatus.textContent = `Failed: ${data.error || 'Unknown error'}`;
                }
            } catch (error) {
                console.error('Error sending listing data to backend:', error);
                alert('Network error. Could not create listing.');
                uploadStatus.textContent = 'Network error. Could not create listing.';
            } finally {
                postListingButton.disabled = false;
            }
        }

        cancelBtn.addEventListener('click', () => {
            window.location.href = 'marketplace.html';
        });
    }
});