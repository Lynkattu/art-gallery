import type { ArtCollection } from "../models/artCollection";

const apiUrl = import.meta.env.VITE_API_URL;

// login user
async function postUserLogin(formData: { email: string; password: string; }) {
    try {
        if (!formData.email || !formData.password) {
            console.log("Email or password missing");
            throw new Error("Email and password are required");
        }

        const res = await fetch(`${apiUrl}/users/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData),
            credentials: "include"
        });
        return res;
    } catch (error) {
        console.error("Error during login:", error);
        throw error;
    }
}

// get authenticated user's profile
async function getUserProfile () {
    try {
        const res = await fetch(`${apiUrl}/users/profile`, {
            credentials: "include"
        });
        return res;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        throw error;
    }
}

// send password reset link to user's email
async function sendResetLink(email: string) {
    try {
        if (!email) {
            console.log("Email missing");
            throw new Error("Email is required");
        }

        const res = await fetch(`${apiUrl}/users/forgot-password`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email }),
            credentials: "include"
        });
        return res;
    } catch (error) {
        console.error("Error sending reset link:", error);
        throw error;
    }
}

// reset password using token from email link
async function resetPassword(token: string, newPassword: string) {
    console.log("Trying to reset password with token:", token);
    try {
        if (!token || !newPassword) {
            console.log("Token or new password missing");
            throw new Error("Token and new password are required");
        }

        const res = await fetch(`${apiUrl}/users/reset-password`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ password: newPassword, token: token }),
            credentials: "include"
        });
        return res;
    } catch (error) {
        console.error("Error resetting password:", error);
        throw error;
    }
}

// change user icon
async function changeUserIcon(userId: string, iconFile: File) {
    try {
        const formData = new FormData();
        formData.append("uploaded_file", iconFile);

        const res = await fetch(`${apiUrl}/users/${userId}/icon`, {
            method: "PUT",
            credentials: "include",
            body: formData
        });
        return res;
    } catch (error) {
        console.error("Error changing user icon:", error);
        throw error;
    }
}

// post art collection
async function postArtCollection(userId: string | undefined, name: string, isPublic: boolean = false) {
    try {
        if (!userId) {
            console.log("User ID is undefined");
            throw new Error("User ID is required to post a collection");
        }
        const res = await fetch(`${apiUrl}/users/${userId}/collections`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ name, isPublic }),
        });
        return res;
    } catch (error) {
        console.error("Error posting art collection:", error);
        throw error;
    }
}

async function fetchUserCollections(userId: string | undefined) {
    try {
        if (!userId) {
            console.log("User ID is undefined");
            throw new Error("User ID is required to fetch collections");
        }

        const res = await fetch(`${apiUrl}/users/${userId}/collections`, {
            credentials: "include"
        });

        const data = await res.json();

        console.log("Fetched collections data:", data);
        return data.collections.map((collection: ArtCollection) => ({
            name: collection.name, 
            id: collection.id, 
            description: collection.description,
            isPublic: collection.isPublic,
            createdAt: new Date(collection.createdAt), 
            updatedAt: new Date(collection.updatedAt)
        }));
    } catch (error) {
        console.error("Error fetching collections:", error);
        throw error;
    }
}

async function deleteArtCollection(userId: string | undefined, collectionId: string) {
    try {
        if (!userId || !collectionId) {
            console.log("User ID or Collection ID is empty or undefined");
            throw new Error("User ID and Collection ID are required to delete a collection");
        }

        const res = await fetch(`${apiUrl}/users/${userId}/collections/${collectionId}`, {
            method: "DELETE",
            credentials: "include"
        });
        
        return res;
    } catch (error) {
        console.error("Error deleting art collection:", error);
        throw error;
    }
}

export { getUserProfile, postUserLogin, sendResetLink, resetPassword, changeUserIcon, postArtCollection, fetchUserCollections, deleteArtCollection };