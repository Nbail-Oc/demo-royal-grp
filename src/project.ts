export const project = {
  name: "Royal Estate",
  developer: "Today Royal Group",
  media: {
    logo: "/media/royal-crest.webp",
    landing: "/media/overview.webp",
    poster: "/media/royal-estate-poster.webp",
    video: "/media/intro_video.mp4",
    explorer: {
      transition: "/media/tower-B-transition.mp4",
      amenityTransition: "/media/mandir-approach.mp4",
      tower: "/media/tower-B-final.webp",
    },
  },
  panels: {
    about: {
      title: "About Us",
      description: "Royal Estate is a residential project by Today Royal Group.",
    },
    careers: {
      title: "Careers",
      description: "Career opportunities will be shared here when they are available.",
    },
    buyers: {
      title: "Buyers Guide",
      description: "The Royal Estate buyers guide is coming soon.",
    },
    enquiry: {
      title: "Contact Us",
      description: "Online enquiries will be available when the project’s enquiry service is connected.",
    },
  },
} as const;
